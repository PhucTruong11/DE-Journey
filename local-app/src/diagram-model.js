const STAGES=['source','ingestion','raw','clean','model','serve','control','observe'];
const normal=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const dimensions=node=>({x:Number(node.x)||0,y:Number(node.y)||0,width:Number(node.width)||240,height:Number(node.height)||112});

export function descendantCount(nodes,id){
  const visited=new Set([id]),queue=[id];
  for(let index=0;index<queue.length;index++)for(const node of nodes)if(node.parentId===queue[index]&&!visited.has(node.id)){visited.add(node.id);queue.push(node.id);}
  return visited.size-1;
}

export function hierarchyView(project,parentId=''){
  const all=project.nodes||[],byId=new Map(all.map(node=>[node.id,node]));
  if(!byId.has(parentId))parentId='';
  const parentOf=node=>node.parentId&&byId.has(node.parentId)&&node.parentId!==node.id?node.parentId:'';
  const ancestors=[],chain=new Set();let cursor=byId.get(parentId);
  while(cursor&&!chain.has(cursor.id)){ancestors.unshift(cursor);chain.add(cursor.id);cursor=byId.get(parentOf(cursor));}
  const nodes=all.filter(node=>parentOf(node)===parentId).map(node=>({...node,childCount:all.filter(child=>parentOf(child)===node.id).length,descendantCount:descendantCount(all,node.id)}));
  const visible=new Set(nodes.map(node=>node.id)),groups=new Map();
  function representative(id){
    const visited=new Set();let node=byId.get(id);
    while(node&&!visited.has(node.id)){if(visible.has(node.id))return node.id;visited.add(node.id);node=byId.get(parentOf(node));}
    return null;
  }
  for(const edge of project.edges||[]){
    const from=representative(edge.from),to=representative(edge.to);
    if(!from||!to||from===to)continue;
    const key=JSON.stringify([from,to,edge.kind]);
    if(!groups.has(key))groups.set(key,{...edge,from,to,count:0,originalIds:[],labels:[]});
    const aggregate=groups.get(key);aggregate.count++;aggregate.originalIds.push(edge.id);
    if(edge.label&&!aggregate.labels.includes(edge.label))aggregate.labels.push(edge.label);
  }
  const edges=[...groups.values()].map(edge=>({...edge,label:edge.labels.slice(0,2).join(' · ')+(edge.labels.length>2?` +${edge.labels.length-2}`:'')}));
  const scope=parentId?descendantCount(all,parentId):all.length;
  return {nodes,edges,ancestors,parentId,hiddenCount:Math.max(0,scope-nodes.length)};
}

export function layoutNodes(nodes,{mode='stages'}={}){
  const rows=[0,0,0],column=stage=>['source','ingestion','raw'].includes(stage)?0:['serve','observe'].includes(stage)?2:1;
  const sorted=[...nodes].sort((a,b)=>(STAGES.indexOf(a.stage)<0?4:STAGES.indexOf(a.stage))-(STAGES.indexOf(b.stage)<0?4:STAGES.indexOf(b.stage)));
  const rowGap=mode==='grid'?148:158;
  const positions=new Map(sorted.map((node,index)=>{const col=mode==='grid'?index%3:column(node.stage),row=mode==='grid'?Math.floor(index/3):rows[col]++;return [node.id,{x:48+col*400,y:78+row*rowGap}];}));
  return nodes.map(node=>({...node,...positions.get(node.id)}));
}

export function edgeGeometry(edge,nodes,edges=[]){
  const from=nodes.find(node=>node.id===edge.from),to=nodes.find(node=>node.id===edge.to);
  if(!from||!to||from.id===to.id)return null;
  const a=dimensions(from),b=dimensions(to),vertical=Math.max(a.x,b.x)<Math.min(a.x+a.width,b.x+b.width);
  const side=vertical?'right':b.x>=a.x?'right':'left';
  function offset(id,outgoing){
    const peers=edges.filter(item=>(outgoing?item.from:item.to)===id).sort((first,second)=>{
      const one=nodes.find(node=>node.id===(outgoing?first.to:first.from)),two=nodes.find(node=>node.id===(outgoing?second.to:second.from));
      return ((one?.y||0)-(two?.y||0))||String(first.id).localeCompare(String(second.id));
    });
    const index=peers.findIndex(item=>item.id===edge.id),height=(outgoing?a:b).height;
    return index<0?height/2:height*(.25+.5*(index+1)/(peers.length+1));
  }
  const start={x:side==='right'?a.x+a.width:a.x,y:a.y+offset(from.id,true)};
  const end={x:vertical?b.x+b.width:side==='right'?b.x:b.x+b.width,y:b.y+offset(to.id,false)};
  let path,labelX,labelY;
  if(vertical){
    const rail=Math.max(a.x+a.width,b.x+b.width)+72;
    path=`M${start.x},${start.y} C${rail},${start.y} ${rail},${end.y} ${end.x},${end.y}`;
    labelX=(start.x+end.x)/8+rail*.75;labelY=(start.y+end.y)/2-10;
  }else{
    // shortcut: whole-column bypasses assume normal node spacing; add obstacle routing if dense free placement is needed.
    const direction=side==='right'?1:-1,bend=Math.max(40,Math.abs(end.x-start.x)*.5);
    const middle=nodes.filter(node=>node.id!==from.id&&node.id!==to.id).map(dimensions).filter(box=>box.x>Math.min(start.x,end.x)&&box.x+box.width<Math.max(start.x,end.x));
    const blocked=middle.some(box=>box.y<=Math.max(start.y,end.y)+16&&box.y+box.height>=Math.min(start.y,end.y)-16);
    labelX=(start.x+end.x)/2;
    if(blocked){
      const railY=Math.max(start.y,end.y,...middle.map(box=>box.y+box.height))+46,turn=Math.min(56,Math.abs(end.x-start.x)/5);
      path=`M${start.x},${start.y} C${start.x+direction*turn},${start.y} ${start.x+direction*turn},${railY} ${start.x+direction*turn*2},${railY} L${end.x-direction*turn*2},${railY} C${end.x-direction*turn},${railY} ${end.x-direction*turn},${end.y} ${end.x},${end.y}`;
      labelY=railY-10;
    }else{
      path=`M${start.x},${start.y} C${start.x+direction*bend},${start.y} ${end.x-direction*bend},${end.y} ${end.x},${end.y}`;
      labelY=(start.y+end.y)/2-10;
    }
  }
  return {path,labelX,labelY,fromPort:start,toPort:end,ribbonWidth:edge.kind==='data'?Math.min(18,3+Math.sqrt(edge.count||1)*2):2};
}

export function placeEdgeBadges(geometry,nodes){
  const boxes=nodes.map(node=>({...dimensions(node),padding:8})),placed=[];
  const overlaps=(a,b)=>a.x<b.x+b.width+(b.padding||0)&&a.x+a.width>b.x-(b.padding||0)&&a.y<b.y+b.height+(b.padding||0)&&a.y+a.height>b.y-(b.padding||0);
  return geometry.map(({geometry:g},index)=>{
    const width=index>=99?38:30,height=22;
    for(const dy of [0,-28,28,-56,56,-84,84,-112,112])for(const dx of [0,-38,38,-76,76]){
      const box={x:g.labelX-width/2+dx,y:g.labelY-height/2+dy,width,height,padding:6};
      if(box.x<8||box.y<8||boxes.some(node=>overlaps(box,node))||placed.some(other=>overlaps(box,other)))continue;
      placed.push(box);return box;
    }
    // shortcut: omit a badge when no nearby space remains; the full connection stays in the list.
    return null;
  });
}

const TECHS=[
  ['python','Python','python',['python']],['pandas','pandas','python',['pandas']],['sqlalchemy','SQLAlchemy','python',['sqlalchemy']],
  ['postgresql','PostgreSQL','sql',['postgresql','postgres']],['sql','SQL','sql',['sql']],['dbt','dbt','dbt',['dbt']],
  ['airflow','Airflow','airflow',['airflow']],['cosmos','Cosmos','airflow',['cosmos']],['docker','Docker','runtime',['docker']],
  ['spark','Spark / PySpark','spark',['pyspark','spark']],['trino','Trino','trino',['trino']],['databricks','Databricks','databricks',['databricks']],
  ['clickhouse','ClickHouse','clickhouse',['clickhouse']],['bigquery','BigQuery','bigquery',['bigquery','big query']],['redshift','Redshift','redshift',['redshift']],
  ['kafka','Kafka','kafka',['kafka']],['redpanda','Redpanda','kafka',['redpanda']],['flink','Flink','flink',['flink']],['feast','Feast','feast',['feast']],
  ['iceberg','Iceberg','iceberg',['iceberg']],['lakekeeper','Lakekeeper','lakekeeper',['lakekeeper']],['looker','Looker','looker',['looker','lookml']],
  ['gx','Great Expectations','gx',['great expectations']],['datahub','DataHub','lineage',['datahub']],['openlineage','OpenLineage','lineage',['openlineage']],
  ['grafana','Grafana','observe',['grafana']],['loki','Loki','observe',['loki']],['prometheus','Prometheus','observe',['prometheus']],
  ['github-actions','GitHub Actions','cicd',['github actions']],['jenkins','Jenkins','cicd',['jenkins']],['duckdb','DuckDB','duckdb',['duckdb']],
  ['streamlit','Streamlit','',['streamlit']],['plotly','Plotly','',['plotly']],['parquet','Parquet','formats',['parquet']],['json','JSON','formats',['json']],['csv','CSV','formats',['csv']],
];
export function groupTechnologies(nodes){
  const groups=new Map();
  function add(id,label,topicId,node){if(!groups.has(id))groups.set(id,{id,label,topicId,nodes:[]});const group=groups.get(id);if(!group.nodes.some(item=>item.id===node.id))group.nodes.push(node);}
  for(const node of nodes)for(const raw of String(node.tech||'').split(/[·,/+]/)){
    const segment=raw.trim(),words=` ${normal(segment).replace(/\bv?\d+(?:\.\d+)+(?:[-\w.]*)?\b/g,'').replace(/[^a-z0-9]+/g,' ').trim()} `;
    if(!segment||/^\s*(?:raw|bronze|silver|gold|source|serving|public_\w+|sql checks|checks)\s*$/i.test(segment))continue;
    const matches=TECHS.filter(([, , ,aliases])=>aliases.some(alias=>words.includes(` ${alias} `)));
    if(matches.length)for(const [id,label,topicId]of matches)add(id,label,topicId,node);
    else{const slug=normal(segment).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||Array.from(segment).map(char=>char.codePointAt(0).toString(16)).join('-');add(`custom-${slug}`,segment,'',node);}
  }
  return [...groups.values()];
}
