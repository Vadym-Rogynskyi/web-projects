import fs from 'node:fs'
import {build} from 'esbuild'
import {sites} from './data.mjs'
for(const [i,[slug,title,category,desc]] of sites.entries()){
 fs.mkdirSync('../'+slug,{recursive:true})
 fs.writeFileSync('../'+slug+'/index.html',`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Forma</title><meta name="description" content="${desc}"><link rel="icon" href="../logo.svg"><link rel="stylesheet" href="../style.css"></head><body data-id="${i}"><script type="module" src="../app.js"></script></body></html>`)
}
await build({entryPoints:['gallery.js','app.js'],minify:true,bundle:true,format:'esm',outdir:'..'})
