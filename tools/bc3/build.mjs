import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=dirname(fileURLToPath(import.meta.url))
const game=resolve(dir,'../../bc3')
const licenses=await Promise.all(['three','cannon-es'].map(p=>readFile(resolve(dir,'node_modules',p,'LICENSE'),'utf8')))
await build({entryPoints:[resolve(game,'source.js')],outfile:resolve(game,'game.js'),bundle:true,minify:true,target:'es2020',nodePaths:[resolve(dir,'node_modules')],banner:{js:'/*\n'+licenses.map(s=>s.replaceAll('*/','')).join('\n')+'\n*/'}})
if(process.argv[2]){
  const html=await readFile(resolve(game,'index.html'),'utf8')
  const js=await readFile(resolve(game,'game.js'),'utf8')
  await writeFile(resolve(process.argv[2]),html.replace('<script src="game.js"></script>',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>'))
}
