import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const entry='src/app.mjs'
const js=(await build({entryPoints:[entry],bundle:true,minify:true,format:'iife',write:false,target:'es2020',legalComments:'none'})).outputFiles[0].text
const read=p=>readFileSync(p,'utf8')
const font=readFileSync('fonts/BarlowCondensed_700Bold.ttf').toString('base64')
const template=read('src/index.html')
const html=template.replace('/*STYLE*/',()=>read('src/ui.css')).replace('FONTDATA',font).replace('/*SCRIPT*/',()=>js.replaceAll('</script','<\\/script'))
const notices=['THREE-LICENSE.txt','fonts/OFL.txt'].map(read).join('\n\n')
writeFileSync('index.html',html.replace('</head>',()=>('<!--\n'+notices.replaceAll('--','—')+'\n-->\n</head>')))
console.log('Built index.html',html.length)
await build({entryPoints:['kit/index.mjs'],bundle:true,format:'esm',outfile:'portable/Stride-v030.mjs',
  banner:{js:'// STRIDE v0.3.0 | Y up, -Z forward | See README.md for the integration example.'},
  target:'es2020',legalComments:'none',minify:false})
