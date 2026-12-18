import {bucket,type Store} from './team-server'
import type {Site} from './checker-sites'
export async function read(store: Store, owner: string) {
  const files = store.from(bucket)
  const { data, error } = await files.list(owner, { limit: 1, sortBy: {column:'name', order:'desc'} })
  if (error) throw error
  if (!data.length) return { version: 0, sites: [] as Site[] }
  const file = data[0].name
  if (!/^\d{12}\.json$/.test(file)) throw Error('Invalid snapshot name')
  const result = await files.download(owner + '/' + file)
  if (result.error) throw result.error
  const sites = JSON.parse(await result.data.text())
  if (!Array.isArray(sites) || sites.some(s => !s?.id || !s?.url || !s.name || typeof s.tag !== 'string'))
    throw Error('Invalid snapshot')
  return { version: Number(file.slice(0,12)), sites: sites.map(row => ({...row, source:row.source ?? ''})) as Site[] }
}

export async function persist(store:Store,owner:string,version:number,updated:Site[]) {
  // Do not overwrite an import made in another tab since we read this list.
  const path = (n: number) => owner + '/' + String(n).padStart(12, '0') + '.json'
  const files = store.from(bucket)
  const body = Buffer.from(JSON.stringify(updated))
  if (body.length > 2_097_152) return false
  const saved = await files.upload(path(version+1), body, {
    contentType:'application/json', cacheControl:'0', upsert:false,
  })
  if (saved.error) return false
  if (version) await files.remove([path(version)]).catch(() => undefined)
  return true
}
export function scoped(id:string,area:string|null) {
  if(!area || area==='bfl') return id
  if(area!=='maps' && area!=='dda') throw Error('Invalid section')
  return area+'-'+id
}
