import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'


export const bucket = 'ai-admin-checker-lists'
export async function account() {
  const store = await cookies()
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {cookies: {
      getAll: () => store.getAll(),
      setAll: updates => updates.forEach(({name, value, options}) => store.set(name, value, options)),
    }},
  )
  const { data, error } = await client.auth.getUser()
  return error ? null : data.user
}

export function storage() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return null
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  }).storage
}

export type Store = NonNullable<ReturnType<typeof storage>>

export const owner = '8480f8c4-fc29-4893-a05c-d57d5f38b770'
export const folder = 'team/' + owner
type Member = { id: string; email: string }
type Invite = { hash: string; expires: number; email: string }

async function load<T>(store: Store, dir: string, name: string): Promise<T | null> {
  const files = store.from(bucket)
  const items = await files.list(dir, {search: name})
  if (items.error) throw items.error
  if (!items.data.some(item => item.name === name)) return null
  const result = await files.download(dir + '/' + name)
  if (result.error) throw result.error
  return JSON.parse(await result.data.text())
}

export async function team(store: Store) {
  const invite = await load<Invite>(store, folder, 'invite.json')
  if (!invite) return {invite:null, member:null}
  const member = await load<Member>(store, folder + '/claims', invite.hash + '.json')
  return {invite, member}
}

export async function listOwner(store: Store, user: {id:string;email_confirmed_at?:string}) {
  if (user.id === owner || !user.email_confirmed_at) return user.id
  const {member} = await team(store)
  return member?.id === user.id ? owner : user.id
}
