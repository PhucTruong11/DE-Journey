import { readFile, realpath, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { repositorySnapshot } from './projects.mjs';

const digest = value => createHash('sha256').update(value).digest('hex').slice(0,20);
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const inside = (root,file) => file.startsWith(root+path.sep);
const safeText = (value,max=160) => typeof value === 'string' && !/[\0-\x1f\x7f]/.test(value) ? value.slice(0,max) : '';
const safeRelative = value => typeof value === 'string' && value.length <= 500 && value.length > 0 && !value.includes('\\') && !/^[a-z]+:/i.test(value) && !value.startsWith('/') && value.split('/').every(part=>part && part!=='.' && part!=='..' && !part.startsWith('.') && !/(?:secret|credential|password|token|private)/i.test(part));
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
const node = (id,label,tech,stage,parentId,evidence,description,status='needs-review') => ({id,label,tech,stage,parentId,evidence,description,status,x:40,y:60,grain:'',key:'',time:'',loading:'',quality:''});

function layer(resource) {
  if(resource.type==='source')return {id:'sources',label:'Sources',stage:'source'};
  if(resource.type==='seed')return {id:'seeds',label:'Seeds / reference',stage:'model'};
  if(resource.type==='snapshot')return {id:'snapshots',label:'Snapshots / history',stage:'model'};
  const value=`${resource.file}/${resource.schema}`.toLowerCase();
  if(/(?:^|[\/_.-])(?:bronze|raw)(?:[\/_.-]|$)/.test(value))return {id:'bronze',label:'Bronze / raw',stage:'raw'};
  if(/(?:^|[\/_.-])(?:silver|stg|staging)(?:[\/_.-]|$)/.test(value))return {id:'silver',label:'Silver / staging',stage:'clean'};
  if(/(?:^|[\/_.-])(?:gold|mart|marts)(?:[\/_.-]|$)/.test(value))return {id:'gold',label:'Gold / marts',stage:'model'};
  if(/(?:^|[\/_.-])(?:int|intermediate)(?:[\/_.-]|$)/.test(value))return {id:'intermediate',label:'Intermediate',stage:'model'};
  return {id:'models',label:'Models',stage:'model'};
}

async function sourceFile(root,prefix,relative){
  if(typeof relative==='string')relative=relative.replaceAll('\\','/');
  if(!safeRelative(relative))return null;
  const value=prefix?`${prefix}/${relative}`:relative;
  try{const actual=await realpath(path.join(root,...value.split('/')));if(!inside(root,actual)||!safeRelative(path.relative(root,actual).split(path.sep).join('/'))||!(await stat(actual)).isFile())return null;return value;}catch{return null;}
}

async function fromManifest(root,filename,prefix,checkedAt){
  const file=await realpath(filename);
  if(!inside(root,file)||!safeRelative(path.relative(root,file).split(path.sep).join('/')))throw new Error('manifest-outside-repository');
  const metadata=await stat(file);
  if(!metadata.isFile()||metadata.size>16*1024*1024)throw new Error('manifest-size-limit');
  const manifest=JSON.parse(await readFile(file,'utf8'));
  if(!object(manifest)||!object(manifest.nodes)||!(manifest.sources===undefined||object(manifest.sources)))throw new Error('invalid-manifest');
  const candidates=[...new Map([...Object.entries(manifest.sources||{}),...Object.entries(manifest.nodes)].filter(([id,value])=>object(value)&&['model','source','seed','snapshot'].includes(value.resource_type)&&id===value.unique_id&&id.startsWith(`${value.resource_type}.`))).entries()].sort(([a],[b])=>a.localeCompare(b));
  const resources=[],warnings=[];let skipped=0,truncated=candidates.length>190;
  for(const [uniqueId,value] of candidates.slice(0,1000)){
    if(resources.length>=190){truncated=true;break;}
    const label=safeText(value.name),source=await sourceFile(root,prefix,value.original_file_path);
    if(!label||!source){skipped++;continue;}
    resources.push({id:`sync-${digest(uniqueId)}`,uniqueId,label,type:value.resource_type,file:source,schema:safeText(value.schema),materialized:['view','table','incremental','ephemeral'].includes(value.config?.materialized)?value.config.materialized:'',dependencies:Array.isArray(value.depends_on?.nodes)?value.depends_on.nodes.filter(id=>typeof id==='string').slice(0,500):[]});
  }
  if(skipped)warnings.push(`${skipped} resource không có source path an toàn/tồn tại; đã bỏ khỏi đề xuất.`);
  if(!resources.length)return {checkedAt,source:'dbt-manifest',state:'unavailable',reason:'no-supported-resources',nodes:[],edges:[],warnings:[...warnings,'Manifest không có resource có source file hợp lệ trong repo.'],truncated,sourceModifiedAt:metadata.mtime.toISOString(),manifestGeneratedAt:date(manifest.metadata?.generated_at),counts:{nodes:0,edges:0}};
  const manifestPath=path.relative(root,file).split(path.sep).join('/');
  const nodes=[node('sync-dbt','dbt transformation','dbt','control','',[manifestPath],'Graph từ manifest có sẵn; chưa xác minh warehouse, freshness hoặc runtime.','implemented')],groups=new Map(),ids=new Map(resources.map(resource=>[resource.uniqueId,resource.id]));
  for(const resource of resources){
    const group=layer(resource);
    if(!groups.has(group.id)){groups.set(group.id,`sync-dbt-${group.id}`);nodes.push(node(groups.get(group.id),group.label,'dbt',group.stage,'sync-dbt',[manifestPath],'Nhóm theo loại resource, path/schema khai báo trong manifest; cần kiểm tra semantic layer.','implemented'));}
    const component=node(resource.id,resource.label,resource.type==='source'?'dbt source':'dbt',group.stage,groups.get(group.id),[resource.file],`${resource.type} được manifest ghi nhận${resource.schema?` · schema ${resource.schema}`:''}. Chỉ xác nhận file/graph; chưa xác minh dữ liệu hoặc trạng thái chạy.`,'implemented');
    if(resource.materialized)component.loading=`Materialization khai báo: ${resource.materialized}. Key/lookback/replay cần đối chiếu source.`;
    nodes.push(component);
  }
  const edges=[],edgeIds=new Set();let omittedDependencies=0;
  for(const resource of resources)for(const dependency of resource.dependencies){const from=ids.get(dependency);if(!from||from===resource.id){omittedDependencies++;continue;}if(edges.length>=500){truncated=true;break;}const id=`sync-edge-${digest(`${dependency}|${resource.uniqueId}`)}`;if(edgeIds.has(id))continue;edgeIds.add(id);edges.push({id,from,to:resource.id,kind:'data',label:'dbt dependency'});}
  if(omittedDependencies)warnings.push(`${omittedDependencies} dependency ngoài phạm vi resource được đề xuất; không tạo cạnh thiếu endpoint.`);
  if(truncated)warnings.push('Đề xuất đã chạm giới hạn resource/cạnh; chỉ hiển thị một phần graph.');
  warnings.push('Manifest là bằng chứng lúc generate; không chứng minh source hiện tại đã deploy hoặc checks pass. Không tự suy luận grain/key từ tên model.');
  return {checkedAt,source:'dbt-manifest',state:'ready',nodes,edges,warnings,truncated,sourceModifiedAt:metadata.mtime.toISOString(),manifestGeneratedAt:date(manifest.metadata?.generated_at),counts:{nodes:nodes.length,edges:edges.length}};
}

async function fromFiles(root,checkedAt){
  const snapshot=await repositorySnapshot(root),nodes=[],groups=new Map();let truncated=snapshot.limitReached;
  const categories=[
    {id:'dbt',label:'dbt / SQL models',tech:'dbt',stage:'model',match:file=>/(?:^|\/)dbt_project\.yml$/.test(file)||/(?:^|\/)models\/.+\.sql$/i.test(file)},
    {id:'airflow',label:'Airflow / DAG files',tech:'Airflow',stage:'control',match:file=>/(?:^|\/)dags\/.+\.py$/i.test(file)},
    {id:'ingestion',label:'Python ingestion',tech:'Python',stage:'ingestion',match:file=>/(?:^|\/)ingestion\/.+\.py$/i.test(file)&&!file.endsWith('/__init__.py')},
    {id:'docker',label:'Docker runtime files',tech:'Docker',stage:'control',match:file=>/(?:^|\/)(?:Dockerfile|[^/]*\.Dockerfile|compose[^/]*\.ya?ml|docker-compose[^/]*\.ya?ml)$/i.test(file)},
  ];
  for(const file of snapshot.files){
    const category=categories.find(category=>category.match(file.path));if(!category)continue;
    if(nodes.length>=199){truncated=true;break;}
    if(!groups.has(category.id)){const id=`sync-${category.id}`;groups.set(category.id,id);nodes.push(node(id,category.label,category.tech,category.stage,'',[file.path],'Nhóm tín hiệu theo tên file; cần xác nhận vai trò và dependency.'));}
    const item=node(`sync-file-${digest(file.path)}`,path.posix.basename(file.path),category.tech,category.stage,groups.get(category.id),[file.path],'File có sẵn trong repo. Chưa đọc/chạy code; dependency và data contract cần xác nhận.');
    nodes.push(item);
  }
  const warnings=['Không có manifest dbt được hỗ trợ. Đề xuất này chỉ dựa vào tên file, không tự suy luận dataflow, runtime, grain/key hoặc kết quả kiểm tra.'];
  if(truncated)warnings.push('Phạm vi quét/đề xuất bị giới hạn; graph có thể chưa đầy đủ.');
  if(!nodes.length)warnings.push('Chưa tìm thấy file cấu trúc được hỗ trợ trong phạm vi quét.');
  return {checkedAt,source:'repo-files',state:nodes.length?'ready':'unavailable',nodes,edges:[],warnings,truncated,counts:{nodes:nodes.length,edges:0}};
}

export async function discoverProject(project){
  const checkedAt=new Date().toISOString();
  if(!project?.repositoryPath)return {checkedAt,source:'repo-files',state:'unavailable',nodes:[],edges:[],warnings:['Project chưa liên kết repo local.'],truncated:false};
  try{
    const root=await realpath(project.repositoryPath);
    if(!(await stat(root)).isDirectory()||root===path.parse(root).root||root.startsWith('\\\\')||root.startsWith('//'))throw new Error('invalid-repository');
    for(const prefix of ['dbt','']){
      const filename=path.join(root,prefix,'target','manifest.json');
      try{await stat(filename);}catch(error){if(error.code==='ENOENT')continue;throw error;}
      return await fromManifest(root,filename,prefix,checkedAt);
    }
    return await fromFiles(root,checkedAt);
  }catch{
    return {checkedAt,source:'dbt-manifest',state:'unavailable',nodes:[],edges:[],warnings:['Không đọc được repo/manifest an toàn hoặc manifest không hợp lệ. Không tạo model suy đoán thay thế.'],truncated:false};
  }
}
