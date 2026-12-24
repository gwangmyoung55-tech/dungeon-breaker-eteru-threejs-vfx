// Eteru 효과를 직업 색으로 뽑기: VFX_BROWSER=... node etebake.mjs <eteru폴더> <출력폴더> <이름,이름..>
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
const [R0,O,only]=process.argv.slice(2),R=R0.replace(/\/?$/,'/');mkdirSync(O,{recursive:true})
const L=JSON.parse(readFileSync(new URL('./etebake.json',import.meta.url)))
const {createRenderer}=await import(R+'mcp/render/browser.mjs'),api=await import(R+'src/api/index.js'),{byId}=await import(R+'src/catalog/collection.js')
const r=createRenderer({root:R,profiles:O+'/prof_'+only.split(',')[0],log:()=>{}})
for(const k of only.split(',')){const q=L[k],s=api.stateOf(byId.get(q.id));s.colors=q.col;const d=s.duration/((s.rate||1)*(s.energy||1))
 const f=await r.render({doc:null,settings:s,times:Array.from({length:q.n},(_,i)=>d*(q.ts?q.ts[i]:q.t[0]+(q.t[1]-q.t[0])*(i+.5)/q.n)),width:q.px*2,height:q.px*2,transparent:true})
 writeFileSync(`${O}/${k}.rgba`,Buffer.concat(f.map(x=>Buffer.from(x.data))));console.log(k,d.toFixed(2))}
await r.close()
