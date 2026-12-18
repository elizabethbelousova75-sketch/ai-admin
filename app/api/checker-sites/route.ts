import {read,persist,scoped} from '@/lib/snapshots'
import {validateTargets} from '@/lib/inspector.mjs'
import { normalizeSite, type Site, type SiteInput } from '@/lib/checker-sites'

import { account, storage, bucket, listOwner } from '@/lib/team-server'
const reply = (value: unknown, status = 200) => Response.json(value, {
  status, headers: { 'Cache-Control': 'private, no-store' },
})
const fail = (status: number) => reply({ error: 'Список сайтов недоступен' }, status)

function parse(input: unknown): SiteInput {
  if (!input || typeof input !== 'object' ||
      !('url' in input) || typeof input.url !== 'string' ||
      !('name' in input) || typeof input.name !== 'string' ||
      !('tag' in input) || typeof input.tag !== 'string') throw Error('Invalid row')
  return normalizeSite(input.url, input.name, input.tag, 'source' in input ? String(input.source) : '')
}

async function handle(request: Request) {
  const user = await account()
  if (!user) return fail(401)
  const store = storage()
  if (!store) return fail(503)
  const info = await store.getBucket(bucket)
  if (info.error || info.data.public !== false) return fail(503)
  const area = new URL(request.url).searchParams.get('area')
  const owner = scoped(!area || area==='bfl' ? await listOwner(store,user) : user.id, area)
  const { version, sites } = await read(store, owner)
  if (request.method === 'GET') return reply(sites)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      request.headers.get('origin') !== new URL(request.url).origin) return fail(403)
  if (Number(request.headers.get('content-length')) > 1_500_000) return fail(413)
  const input = await request.json().catch(() => null)
  let updated: Site[]
  if (request.method === 'PATCH') {
    if (typeof input?.tag !== 'string' || typeof input?.source !== 'string' ||
        input.tag.length > 500 || input.source.length > 300) return fail(400)
    const previous = sites.find(s => s.id === input.id)
    if (!previous) return fail(404)
    if (previous.tag !== input.oldTag || previous.source !== input.oldSource) return fail(409)
    if(JSON.stringify(previous.targets||[])!==JSON.stringify(input.oldTargets||[])) return fail(409)
    let targets:string[]
    try { targets=validateTargets(input.targets||[]) as string[] } catch { return fail(400) }
    const last=JSON.stringify(previous.targets||[])===JSON.stringify(targets)?previous.last:undefined
    updated = sites.map(s => s.id === input.id ? {...s,targets,last,tag:input.tag.trim(),source:input.source.trim()} : s)
  } else if (request.method === 'DELETE') {
    if (typeof input?.id !== 'string') return fail(400)
    updated = sites.filter(s => s.id !== input.id)
  } else {
    if (!Array.isArray(input) || !input.length || input.length > 250) return fail(400)
    updated = [...sites]
    const seen = new Set(sites.map(s => s.url))
    try {
      for (const item of input) {
        const site = parse(item)
        if (seen.has(site.url)) continue
        seen.add(site.url)
        updated.push({id: crypto.randomUUID(), ...site})
      }
    } catch {return fail(400)}
  }
  if (request.method !== 'PATCH' && updated.length === sites.length) return reply(sites)

  if(!await persist(store,owner,version,updated)) return fail(409)
  return reply(updated)
}

const run = (request: Request) => handle(request).catch(() => fail(502))
export { run as GET, run as POST, run as PATCH, run as DELETE }
