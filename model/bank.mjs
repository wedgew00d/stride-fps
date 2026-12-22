// Runs in a local worker embedded by build.mjs. Direct source users fall back to lazy DSP.
import {types,keyOf,renderVoice} from './foley.mjs'
for(const type of types)for(const slot of [0,1])for(let variant=0;variant<(type==='shot'?4:1);variant++){
 const def={type,slot,variant},key=keyOf(def),pcm=renderVoice(def)
 postMessage({key,pcm},pcm.map(x=>x.buffer))
}
close()
