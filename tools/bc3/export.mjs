// Run in Node >=22. The models use vertex colour and PBR materials and need no external textures.
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {makeMachine,makePitcher,makeCup,group} from './models.mjs'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const out=resolve(process.argv[2]||'glb')
await mkdir(out,{recursive:true})
for(const [name,prop] of [['Doppio',makeMachine().g],['Lagoon',makeCup(-1)],['Mandarin',makeCup(1)],['Pitcher',makePitcher()]]){
  const root=group(name)
  root.add(prop)
  root.scale.setScalar(.1) // GLB uses metres
  const data=await new GLTFExporter().parseAsync(root,{binary:true,trs:true})
  await writeFile(resolve(out,name+'.glb'),new Uint8Array(data))
}
