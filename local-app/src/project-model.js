export const modelForSave = ({snapshot,id,updatedAt,...model}) => model;

export function technologyTopics(tech, topics) {
  const words=` ${String(tech).toLowerCase().replace(/([a-z])(?=\d)/g,'$1 ').replace(/[^a-z0-9]+/g,' ')} `;
  const aliases={duckdb:['duckdb'],kafka:['kafka','redpanda'],cdc:['debezium','cdc'],python:['python','pandas','sqlalchemy'],sql:['sql','postgresql','postgres'],airflow:['airflow','cosmos'],runtime:['docker','linux','git'],cicd:['github actions','jenkins','gitlab ci'],spark:['spark','pyspark'],lineage:['openlineage','datahub'],gx:['great expectations','gx'],observe:['grafana','loki','prometheus']};
  const technologies=new Set(['dbt','trino','databricks','kafka','flink','feast','iceberg','lakekeeper','bigquery','redshift','clickhouse','looker',...Object.keys(aliases)]);
  return topics.filter(topic=>technologies.has(topic.id)&&(aliases[topic.id]||[topic.id]).some(alias=>words.includes(` ${alias} `)));
}

export function toMermaid(project) {
  const keys=new Map(project.nodes.map((node,index)=>[node.id,`n${index}`]));
  // Mermaid entity codes keep user text inside quoted labels, including directive-like text.
  const label=value=>String(value).replace(/[\n\r]/g,' ').replace(/["#&<>`\\\[\]{}|]/g,char=>`#${char.codePointAt(0)};`);
  const title=node=>`${label(node.label)}${node.tech?` · ${label(node.tech)}`:''}`;
  const children=new Map(),definitions=[],visited=new Set();
  for(const node of project.nodes)if(node.parentId&&keys.has(node.parentId)&&node.parentId!==node.id){
    if(!children.has(node.parentId))children.set(node.parentId,[]);
    children.get(node.parentId).push(node);
  }
  function render(node,depth=1){
    if(visited.has(node.id))return;
    visited.add(node.id);
    const indent='  '.repeat(depth),nested=children.get(node.id);
    if(nested?.length){
      definitions.push(`${indent}subgraph g${keys.get(node.id)}["${title(node)}"]`,`${indent}  ${keys.get(node.id)}["${title(node)}"]`);
      for(const child of nested)render(child,depth+1);
      definitions.push(`${indent}end`);
    }else definitions.push(`${indent}${keys.get(node.id)}["${title(node)}"]`);
  }
  for(const node of project.nodes)if(!node.parentId||!keys.has(node.parentId)||node.parentId===node.id)render(node);
  // Stored models are validated; keep this pure exporter bounded for a malformed draft too.
  for(const node of project.nodes)render(node);
  const kinds={data:'Dữ liệu',control:'Điều phối',metadata:'Metadata'};
  return ['flowchart LR',...definitions,...project.edges.map(edge=>`  ${keys.get(edge.from)} ${edge.kind==='data'?'-->':'-.->'}|"${label(kinds[edge.kind])}${edge.label?` · ${label(edge.label)}`:''}"| ${keys.get(edge.to)}`)].join('\n');
}
