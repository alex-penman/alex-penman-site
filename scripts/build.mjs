import { build } from 'esbuild';
import { mkdir, cp, readFile, writeFile } from 'node:fs/promises';
await mkdir('dist/assets',{recursive:true});
await cp('assets','dist/assets',{recursive:true});
await cp('index.html','dist/index.html');
await cp('admin.html','dist/admin.html');
await build({entryPoints:['src/booking.js'],bundle:true,define:{'process.env.NEON_AUTH_BASE_URL':JSON.stringify(process.env.NEON_AUTH_BASE_URL||'')},format:'esm',target:'es2022',outfile:'dist/assets/booking.js',minify:true});

await build({entryPoints:['src/admin.js'],bundle:true,define:{'process.env.NEON_AUTH_BASE_URL':JSON.stringify(process.env.NEON_AUTH_BASE_URL||'')},format:'esm',target:'es2022',outfile:'dist/assets/admin.js',minify:true});
