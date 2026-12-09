import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProjectStore, ProjectError } from './projects.mjs';
import { createRuntimeMonitor } from './runtime.mjs';
import { discoverProject } from './discovery.mjs';

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

async function readBody(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) throw new ProjectError(415, 'Use application/json');
  let length = 0;
  const parts = [];
  for await (const part of request) {
    length += part.length;
    if (length > 1024 * 1024) throw new ProjectError(413, 'Project request exceeds 1 MiB');
    parts.push(part);
  }
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); }
  catch { throw new ProjectError(400, 'Invalid JSON'); }
}

export function createAppServer({ directory = path.join(appRoot, 'dist'), projectDirectory = path.join(appRoot, '.data'), runtimeMonitor } = {}) {
  const base = path.resolve(directory);
  const projects = createProjectStore(projectDirectory);
  const runtime = runtimeMonitor ?? createRuntimeMonitor({directory:projectDirectory});
  return createServer(async (request, response) => {
    response.setHeader('Content-Security-Policy', CSP);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Cache-Control', 'no-store');
    const fail = (status, message) => {
      response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(request.method === 'HEAD' ? '' : message);
    };
    if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(request.headers.host ?? '')) return fail(403, 'Local access only');
    if ((request.url ?? '').split('?')[0].startsWith('/api/')) {
      const json = (status, body) => { response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(body)); };
      const origin = request.headers.origin;
      if (request.headers['x-atlas-client'] !== '1' || (origin && origin !== `http://${request.headers.host}`) || (request.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(request.headers['sec-fetch-site']))) return json(403, { error: 'Same-origin Atlas access only' });
      if((request.url??'').split('?')[0]==='/api/mcp/config'){
        if(request.method!=='GET')return json(405,{error:'MCP configuration accepts GET only'});
        const projectId=new URL(request.url,'http://localhost').searchParams.get('projectId')||'';
        try{
          if(projectId&&!(await projects.list()).some(p=>p.id===projectId))return json(404,{error:'Project not found'});
          const {mcpConfiguration}=await import('./mcp-config.mjs');
          return json(200,mcpConfiguration(projectId,projectDirectory));
        }catch{return json(500,{error:'MCP configuration unavailable'});}
      }
      const match = /^\/api\/projects(?:\/([a-zA-Z0-9_-]{1,80})(\/(?:refresh|runtime|discovery))?)?$/.exec((request.url ?? '').split('?')[0]);
      if (!match) return json(404, { error: 'Unknown API route' });
      const [, id, action] = match;
      try {
        if (request.method === 'GET' && !id) return json(200, { projects: await projects.list() });
        if(action==='/discovery'){
          if(request.method!=='GET')return json(405,{error:'Discovery accepts GET only'});
          const project=(await projects.list()).find(project=>project.id===id);
          return project?json(200,await discoverProject(project)):json(404,{error:'Project not found'});
        }
        if (action==='/runtime') {
          if(request.method!=='GET')return json(405,{error:'Runtime connector accepts GET only'});
          const project=(await projects.list()).find(project=>project.id===id);
          return project?json(200,await runtime.read(project)):json(404,{error:'Project not found'});
        }
        if (request.method === 'POST' && !id) { const body = await readBody(request); return json(201, await projects.create(body?.project)); }
        if (request.method === 'PUT' && id && !action) { const body = await readBody(request); return json(200, await projects.update(id, body?.project)); }
        if (request.method === 'DELETE' && id && !action) { const body = await readBody(request); return json(200, await projects.remove(id, body?.revision)); }
        if (request.method === 'POST' && id && action==='/refresh') { const body = await readBody(request); return json(200, await projects.refresh(id, body?.revision)); }
        return json(405, { error: 'Method not allowed' });
      } catch (error) { return json(error instanceof ProjectError ? error.status : 500, { error: error instanceof ProjectError ? error.message : 'Could not save project. Check local storage access and retry.' }); }
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      return fail(405, 'Read-only local app');
    }
    let pathname;
    try { pathname = decodeURIComponent((request.url ?? '/').split('?')[0]); }
    catch { return fail(400, 'Malformed path'); }
    if (!pathname.startsWith('/') || !/^\/[a-zA-Z0-9_./-]*$/.test(pathname) || pathname.split('/').some(segment => segment.startsWith('.'))) return fail(404, 'Not found');
    if (pathname === '/') pathname = '/index.html';
    const isEntry = ['/index.html', '/styles.css', '/workspace.css', '/content.json'].includes(pathname);
    if (!isEntry && !pathname.startsWith('/assets/')) return fail(404, 'Not found');
    const extension = path.extname(pathname);
    if (!MIME[extension]) return fail(404, 'Not found');
    try {
      const [realBase, file] = await Promise.all([realpath(base), realpath(path.join(base, pathname))]);
      if (!file.startsWith(`${realBase}${path.sep}`)) return fail(404, 'Not found');
      const metadata = await stat(file);
      if (!metadata.isFile()) return fail(404, 'Not found');
      response.writeHead(200, { 'Content-Type': MIME[extension], 'Content-Length': metadata.size });
      if (request.method === 'HEAD') return response.end();
      const stream = createReadStream(file);
      stream.on('error', () => response.destroy());
      stream.pipe(response);
    } catch { fail(404, 'Not found'); }
  });
}

export async function startServer({ port = 4173, directory, projectDirectory, runtimeMonitor } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be an integer between 0 and 65535');
  const server = createAppServer({ directory, projectDirectory, runtimeMonitor });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = await startServer({ port: Number(process.env.PORT ?? 4173) });
  console.log(`DE Atlas local: http://127.0.0.1:${server.address().port} (Ctrl+C to stop)`);
}
