import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const entry='src/app.mjs'
const payload=(await build({entryPoints:['model/bank.mjs'],bundle:true,minify:true,write:false,format:'iife',target:'es2020'})).outputFiles[0].text
const define={__STRIDE_PCM_WORKER__:JSON.stringify(payload)}
writeFileSync('studio/deck-data.mjs',"// STRIDE v0.8.0 • fixed lighting plate, no foreground art.\nexport default 'data:image/webp;base64,"+readFileSync('art/STRIDE-v044-Deck.webp').toString('base64')+"'\n")
const js=(await build({entryPoints:[entry],define,bundle:true,minify:true,format:'iife',write:false,target:'es2020',legalComments:'none'})).outputFiles[0].text
const read=p=>readFileSync(p,'utf8')
const font=readFileSync('fonts/BarlowCondensed_700Bold.ttf').toString('base64')
const template=read('src/index.html')
const html=template.replace('/*STYLE*/',()=>read('src/ui.css')+'\n'+read('studio/studio.css')).replace('FONTDATA',font).replace('/*SCRIPT*/',()=>js.replaceAll('</script','<\\/script'))
const notices=['THREE-LICENSE.txt','fonts/OFL.txt','FFLATE-LICENSE.txt','art/OFL.txt'].map(read).join('\n\n')
writeFileSync('index.html',html.replace('</head>',()=>('<!--\n'+notices.replaceAll('--','—')+'\n-->\n</head>')))
writeFileSync('examples/Stride-v080-Studio.html',read('index.html').replace('<body>','<body data-direct>'))
console.log('Built index.html',html.length)
await build({entryPoints:['kit/index.mjs'],bundle:true,format:'esm',outfile:'portable/Stride-v080.mjs',
  banner:{js:'// STRIDE v0.8.0 | Y up, -Z forward | See README.md for the integration example.'},
  target:'es2020',legalComments:'none',minify:false})
// Rendering is optional; the host must supply one instance of Three (same as its scene).
await build({entryPoints:['model/index.mjs'],bundle:true,external:['three'],format:'esm',target:'es2020',outfile:'portable/Stride-Arms-v080.mjs'})
const sample=(await build({entryPoints:['examples/view.mjs'],define,bundle:true,format:'iife',target:'es2020',minify:true,write:false,legalComments:'none'})).outputFiles[0].text
writeFileSync('examples/Stride-v080-Minimal.html','<!doctype html><html lang="ja"><meta charset="utf-8"><title>STRIDE v0.8.0 • Kit</title><style>body{margin:0;background:#14232c;color:white;overflow:hidden;font:16px sans-serif}aside{position:fixed;top:25px;left:24px;line-height:2;pointer-events:none}b{color:#8dfce1}</style><body><aside><b>STRIDE　v0.8.0</b>　/　MINIMAL HOST<br>J 武装　K 両腕　L 操縦桿　P ライト<br>WASD 移動　Shift 疾走　Space 跳ぶ　C 滑走<br>左クリック 射撃　右クリック 照準　R 装填　Q 切替　F 近接</aside><!--'+notices.replaceAll('--','—')+'--><script>'+sample.replaceAll('</script','<\\/script')+'</script></body></html>')

await build({entryPoints:['src/sound.mjs'],define,bundle:true,format:'esm',target:'es2020',outfile:'portable/Stride-Audio-v080.mjs'})
