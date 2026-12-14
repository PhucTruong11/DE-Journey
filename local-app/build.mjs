import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { topics, stages } from './topics.mjs';
import { indexContent } from './model.mjs';

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.dirname(appRoot);
const dist = path.join(appRoot, 'dist');
const { svgFiles, ...content } = await indexContent(repositoryRoot, topics, stages);
await mkdir(path.join(dist, 'assets'), { recursive: true });
const assets = {};
for (const source of svgFiles) {
  const bytes = await readFile(path.join(repositoryRoot, source));
  const name = `${path.basename(source, '.svg')}-${createHash('sha256').update(bytes).digest('hex').slice(0, 12)}.svg`;
  await writeFile(path.join(dist, 'assets', name), bytes);
  assets[source] = `/assets/${name}`;
}
await writeFile(path.join(dist, 'content.json'), JSON.stringify({ ...content, assets, builtAt: new Date().toISOString() }));
await Promise.all(['index.html', 'styles.css', 'workspace.css'].map(file => copyFile(path.join(appRoot, file), path.join(dist, file))));
await copyFile(path.join(appRoot,'learn.css'),path.join(dist,'assets','learn.css'));
const result = await build({
  entryPoints: [path.join(appRoot, 'src', 'app.js')],
  bundle: true,
  splitting: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  minify: true,
  outdir: path.join(dist, 'assets'),
  entryNames: 'app',
  chunkNames: 'chunk-[hash]',
  assetNames: 'asset-[hash]',
  metafile: true,
  logLevel: 'warning',
});
const bytes = Object.values(result.metafile.outputs).reduce((total, output) => total + output.bytes, 0);
console.log(`Built ${content.documents.length} documents, ${topics.length} topics; JS assets ${(bytes / 1024).toFixed(0)} KiB (Mermaid and Three.js load on demand).`);
