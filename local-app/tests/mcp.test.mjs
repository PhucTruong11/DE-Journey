import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm,readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { createAtlasMcp } from '../mcp.mjs';
import { mcpConfiguration,MCP_TOOLS } from '../mcp-config.mjs';
import { createProjectStore } from '../projects.mjs';
import { startServer } from '../server.mjs';

test('MCP reader enforces project scope, validates IDs, exposes no writes and leaves storage unchanged',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'atlas-mcp-'));let client,server;
  try{
    const store=createProjectStore(directory),a=await store.create({name:'A',tasks:[{id:'t',title:'Review',done:false}]}),b=await store.create({name:'B'});
    const before=await readFile(path.join(directory,'projects.json'),'utf8'),calls=[];
    assert.throws(()=>createAtlasMcp({directory}));
    server=createAtlasMcp({directory,projectId:a.id,runtimeMonitor:{read:async p=>{calls.push(p.id);return {connection:'offline'};}}});
    client=new Client({name:'atlas-test',version:'1.0.0'});const [left,right]=InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(left),client.connect(right)]);
    const {tools}=await client.listTools();assert.deepEqual(tools.map(t=>t.name),MCP_TOOLS);assert.ok(tools.every(t=>t.annotations.readOnlyHint&&!t.annotations.destructiveHint));
    const list=JSON.parse((await client.callTool({name:MCP_TOOLS[0],arguments:{}})).content[0].text);assert.deepEqual(list.projects.map(p=>p.id),[a.id]);
    assert.equal((await client.callTool({name:MCP_TOOLS[1],arguments:{projectId:b.id}})).isError,true);
    assert.equal((await client.callTool({name:MCP_TOOLS[2],arguments:{projectId:b.id}})).isError,true);assert.equal(calls.length,0);
    assert.equal((await client.callTool({name:MCP_TOOLS[1],arguments:{projectId:'../secret'}})).isError,true);
    const record=JSON.parse((await client.callTool({name:MCP_TOOLS[1],arguments:{projectId:a.id}})).content[0].text);assert.equal(record.tasks.length,1);assert.equal(record.repositoryPath,undefined);assert.equal(record.snapshot,undefined);
    await client.callTool({name:MCP_TOOLS[2],arguments:{projectId:a.id}});assert.deepEqual(calls,[a.id]);
    assert.equal((await client.callTool({name:'atlas_trigger_pipeline',arguments:{projectId:a.id}})).isError,true);
    assert.equal(await readFile(path.join(directory,'projects.json'),'utf8'),before);
  }finally{await client?.close();await server?.close();await rm(directory,{recursive:true,force:true});}
});
test('exported MCP stdio configuration completes a real SDK handshake',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'atlas-stdio-'));
  const project=await createProjectStore(directory).create({name:'Stdio fixture'});
  const config=mcpConfiguration(project.id,directory).config.mcpServers['de-atlas'];
  const client=new Client({name:'atlas-stdio-test',version:'1.0.0'}),transport=new StdioClientTransport(config);
  try{await client.connect(transport);assert.equal((await client.listTools()).tools.length,3);assert.deepEqual(JSON.parse((await client.callTool({name:MCP_TOOLS[0],arguments:{}})).content[0].text).projects.map(p=>p.id),[project.id]);}finally{await client.close();await rm(directory,{recursive:true,force:true});}
});
test('MCP config API has same origin guard, existing project scope and no mutation route',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'atlas-config-'));let server;
  try{
    const project=await createProjectStore(directory).create({name:'Scoped'});
    server=await startServer({port:0,projectDirectory:directory});const base=`http://127.0.0.1:${server.address().port}`,headers={'X-Atlas-Client':'1'};
    assert.equal((await fetch(`${base}/api/mcp/config`)).status,403);
    assert.equal((await fetch(`${base}/api/mcp/config`,{headers:{...headers,Origin:'https://other.test'}})).status,403);
    assert.equal((await fetch(`${base}/api/mcp/config?projectId=missing`,{headers})).status,404);
    const body=await (await fetch(`${base}/api/mcp/config?projectId=${project.id}`,{headers})).json();assert.ok(body.config.mcpServers['de-atlas'].args.includes(project.id));
    assert.equal((await fetch(`${base}/api/mcp/config`,{method:'POST',headers})).status,405);
  }finally{await new Promise(resolve=>server?server.close(resolve):resolve());await rm(directory,{recursive:true,force:true});}
});
