import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MCP_TOOLS=['atlas_list_projects','atlas_get_project','atlas_get_runtime'];
export function mcpConfiguration(projectId='',directory=path.join(path.dirname(fileURLToPath(import.meta.url)),'.data')){
  return {scope:projectId?`Chỉ project ${projectId}`:'Tất cả project đã đăng ký trong Atlas',tools:MCP_TOOLS,config:{mcpServers:{'de-atlas':{command:process.execPath,args:[path.join(path.dirname(fileURLToPath(import.meta.url)),'mcp.mjs'),...(projectId?['--project-id',projectId]:['--all-projects'])],env:{DE_ATLAS_PROJECT_DIRECTORY:path.resolve(directory)}}}}};
}
