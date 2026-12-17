import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { normalizeSite, type Site, type SiteInput } from '@/lib/checker-sites'

const bucket = 'ai-admin-checker-lists'
const reply = (value: unknown, status = 200) => Response.json(value, {
  status, headers: { 'Cache-Control': 'private, no-store' },
})
const fail = (status: number) => reply({ error: 'Список сайтов недоступен' }, status)

async function account() {
  const store = await cookies()
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {cookies: {
      getAll: () => store.getAll(),
      setAll: updates => updates.forEach(({name, value, options}) => store.set(name, value, options)),
    }},
  )
  const { data, error } = await client.auth.getUser()
  return error ? null : data.user?.id
}

function storage() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return null
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  }).storage
}

type Store = NonNullable<ReturnType<typeof storage>>

async function read(store: Store, owner: string) {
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

function parse(input: unknown): SiteInput {
  if (!input || typeof input !== 'object' ||
      !('url' in input) || typeof input.url !== 'string' ||
      !('name' in input) || typeof input.name !== 'string' ||
      !('tag' in input) || typeof input.tag !== 'string') throw Error('Invalid row')
  return normalizeSite(input.url, input.name, input.tag, 'source' in input ? String(input.source) : '')
}

async function handle(request: Request) {
  const owner = await account()
  if (!owner) return fail(401)
  const store = storage()
  if (!store) return fail(503)
  const info = await store.getBucket(bucket)
  if (info.error || info.data.public !== false) return fail(503)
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
    updated = sites.map(s => s.id === input.id ? {...s,tag:input.tag.trim(),source:input.source.trim()} : s)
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

  // Do not overwrite an import made in another tab since we read this list.
  const path = (n: number) => owner + '/' + String(n).padStart(12, '0') + '.json'
  const files = store.from(bucket)
  const body = Buffer.from(JSON.stringify(updated))
  if (body.length > 2_097_152) return fail(413)
  const saved = await files.upload(path(version+1), body, {
    contentType:'application/json', cacheControl:'0', upsert:false,
  })
  if (saved.error) return fail(409)
  if (version) await files.remove([path(version)]).catch(() => undefined)
  return reply(updated)
}

const run = (request: Request) => handle(request).catch(() => fail(502))
export { run as GET, run as POST, run as PATCH, run as DELETE }
