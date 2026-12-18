import {account,storage,bucket,listOwner} from '@/lib/team-server'
import {read,persist,scoped} from '@/lib/snapshots'
import {runInspection} from '@/lib/inspector.mjs'
export const maxDuration=60
export async function POST(req:Request) {
  const url=new URL(req.url)
  const fail=(status:number)=>Response.json({error:'Не удалось выполнить проверку'},{status})
  if(req.headers.get('origin')!==url.origin) return fail(403)
  const user=await account()
  if(!user) return fail(401)
  const store=storage()
  if(!store || (await store.getBucket(bucket)).data?.public!==false) return fail(503)
  const area=url.searchParams.get('area')
  const owner=scoped(!area || area==='bfl'?await listOwner(store,user):user.id,area)
  const site=(await read(store,owner)).sites.find(s=>s.id===url.searchParams.get('id'))
  if(!site) return fail(404)
  const result=await runInspection(site)
  let saved=false
  for(let i=0;i<3 && !saved;i++){
    if(owner!==user.id && (!area||area==='bfl') && await listOwner(store,user)!==owner) return fail(403)
    const {sites,version}=await read(store,owner)
    const current=sites.find(s=>s.id===site.id)
    if(!current || JSON.stringify(current.targets)!==JSON.stringify(site.targets) || (current.last && current.last.at>result.last.at)) break
    current.last=result.last as typeof current.last
    saved=await persist(store,owner,version,sites)
  }
  return Response.json({...result,saved},{headers:{'Cache-Control':'no-store'}})
}
