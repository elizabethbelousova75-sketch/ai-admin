import { createHash, randomBytes } from 'node:crypto'
import { account, storage, bucket, owner, folder, team } from '@/lib/team-server'

const reply = (value: object, status = 200) => Response.json(value, {
  status, headers: {'Cache-Control':'private, no-store'},
})
const fail = (status: number) => reply({error:true},status)

async function handle(req: Request) {
  const user = await account()
  if (!user) return fail(401)
  const admin = user.id === owner
  if (req.method !== 'GET' && (req.headers.get('origin') !== new URL(req.url).origin ||
      req.headers.get('content-type') !== 'application/json')) return fail(403)
  if (!admin && !['GET','PATCH'].includes(req.method)) return fail(403)
  const store = storage()
  if (!store || (await store.getBucket(bucket)).data?.public !== false) return fail(503)
  const files = store.from(bucket)
  const path = folder + '/invite.json'
  const {invite,member} = await team(store)
  if (req.method === 'GET') {
    if (!admin) return reply({shared:member?.id === user.id})
    return reply({admin, member:member?.email, pending:!!invite && !member, expired:invite && !member && invite.expires<=Date.now()})
  }
  if (req.method === 'DELETE') {
    if (invite && (await files.remove([path])).error) return fail(503)
    if (invite && member) await files.remove([folder+'/claims/'+invite.hash+'.json'])
    return reply({admin})
  }
  const input = await req.json()
  const digest = (code:string) => createHash('sha256').update(code).digest('hex')
  const options = {contentType:'application/json', cacheControl:'0', upsert:false}
  if (req.method === 'POST') {
    if (invite) return fail(409)
    const email = String(input.email || '').trim().toLowerCase()
    if (!email || (!/^\S+@\S+\.\S+$/.test(email) || email.length>254)) return fail(400)
    const code = randomBytes(24).toString('hex')
    const record = {hash:digest(code),expires:Date.now()+86400000,email}
    if ((await files.upload(path,Buffer.from(JSON.stringify(record)),options)).error) return fail(409)
    return reply({admin, pending:true, code})
  }
  if (admin || !user.email_confirmed_at || !user.email || !invite || member ||
      (invite.email && invite.email !== user.email.toLowerCase()) ||
      invite.expires <= Date.now() || typeof input.code !== 'string' || digest(input.code)!==invite.hash)
    return fail(403)
  const record = {id:user.id,email:user.email}
  const claim = folder + '/claims/' + invite.hash + '.json'
  if ((await files.upload(claim,Buffer.from(JSON.stringify(record)),options)).error) return fail(409)
  return reply({shared:true})
}
const run = (req: Request) => handle(req).catch(()=>fail(502))
export {run as GET, run as DELETE, run as POST, run as PATCH}
