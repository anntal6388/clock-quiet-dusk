import { build } from 'esbuild';
await build({entryPoints:['ripple/main.tsx'], jsx:"automatic", bundle:true, minify:true, define:{'process.env.NODE_ENV':'"production"'}, outfile:'ripple/ripple.js'});
