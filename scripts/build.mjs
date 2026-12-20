import { buildCourses } from '../courses/build.mjs';
import { build } from 'esbuild';
import { mkdir, cp, rm } from 'node:fs/promises';
await rm('public',{recursive:true,force:true});
await mkdir('public/assets',{recursive:true});
await cp('assets','public/assets',{recursive:true});
await cp('index.html','public/index.html');
await cp('admin.html','public/admin.html');
await build({entryPoints:['src/booking.js'],bundle:true,define:{'process.env.NEON_AUTH_BASE_URL':JSON.stringify(process.env.NEON_AUTH_BASE_URL||'')},format:'esm',target:'es2022',outfile:'public/assets/booking.js',minify:true});

await build({entryPoints:['src/admin.js'],bundle:true,define:{'process.env.NEON_AUTH_BASE_URL':JSON.stringify(process.env.NEON_AUTH_BASE_URL||'')},format:'esm',target:'es2022',outfile:'public/assets/admin.js',minify:true});

await buildCourses();
