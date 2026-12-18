import {area} from './checker-sites'
import type { Site, SiteInput } from './checker-sites'

async function request(method: string, body?: unknown): Promise<Site[]> {
  const response = await fetch('/api/checker-sites?area='+area(), {
    method, cache: 'no-store', credentials: 'same-origin',
    ...(body === undefined ? {} : { headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) }),
  })
  if (!response.ok) throw Error('Список недоступен')
  const entries = await response.json()
  if (!Array.isArray(entries)) throw Error('Ошибка загрузки')
  return entries
}

export const loadSites = () => request('GET')
export const insertSites = (items: SiteInput[]) => request('POST', items)
export const deleteSite = (id: string) => request('DELETE', {id})

export const updateSite = (site: Site, tag: string, source: string, targets:string[]) =>
  request('PATCH', {id:site.id, tag, source, oldTag:site.tag, oldSource:site.source,targets,oldTargets:site.targets||[]})
