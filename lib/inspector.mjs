import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'
import http from 'node:http'
import https from 'node:https'

const privateAddresses = new BlockList()
for (const [ip,mask] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',3]])
  privateAddresses.addSubnet(ip,mask)

async function fetchPage(address, method, deadline, redirects=4) {
  const url=new URL(address)
  if (!['http:','https:'].includes(url.protocol) || url.port || url.username || url.password ||
      !url.hostname.includes('.') || isIP(url.hostname) || url.hostname.endsWith('.local')) throw Error('Недоступный адрес')
  const {address:ip}=await lookup(url.hostname,{family:4})
  if(privateAddresses.check(ip)) throw Error('Локальный адрес недоступен')
  const transport=url.protocol==='https:'?https:http
  const response = await new Promise((resolve,reject)=>{
    const request=transport.request(url,{
      method, agent:false, family:4, signal:deadline,
      lookup:(_,options,cb)=>cb(null,ip,4),
      headers:{'User-Agent':'AI-Admin Site Checker/1.0','Accept-Encoding':'identity'}
    },resolve)
    request.on('error',reject)
    request.end()
  })
  const status=response.statusCode
  if([301,302,303,307,308].includes(status) && response.headers.location) {
    response.destroy()
    if (!redirects) throw Error('Слишком много перенаправлений')
    return fetchPage(new URL(response.headers.location,url),method,deadline,redirects-1)
  }
  if(method==='HEAD') {response.destroy();return {status}}
  const buffers=[]
  let bytes=0
  for await (const chunk of response) {
    bytes+=chunk.length
    if (bytes>8*1024*1024) throw Error('Страница больше 8 МБ')
    buffers.push(chunk)
  }
  return {url,status,bytes,html:Buffer.concat(buffers).toString('utf8')}
}

function attribute(tag, key) {
  const pattern=new RegExp('\\s'+key+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i')
  return pattern.exec(tag)?.slice(1).find(v=>v!==undefined) || ''
}
const text = value => value?.replace(/<[^>]+>/g,' ').replaceAll('&amp;','&').replace(/\s+/g,' ').trim().slice(0,450)||null

const socialHost = /(^|\.)(vk\.com|vk\.ru|t\.me|telegram\.me|ok\.ru|youtube\.com|youtu\.be|wa\.me|whatsapp\.com|instagram\.com|facebook\.com|fb\.com|twitter\.com|x\.com|linkedin\.com|viber\.com|tiktok\.com|rutube\.ru|max\.ru|dzen\.ru)$/i
function identity(address) {
  const u=new URL(address)
  const host=u.hostname.replace(/^(www|m)\./,'').replace(/^vk\.ru$/,'vk.com').replace(/^telegram\.me$/,'t.me')
  const path=u.pathname.replace(/\/+$/,'')
  if (host==='api.whatsapp.com' || host==='wa.me') {
    const number=(u.searchParams.get('phone') || path.slice(1)).replace(/^\+/,'')
    if (/^\d+$/.test(number)) return 'wa.me/'+number
  }
  for(const k of [...u.searchParams.keys()]) if(/^utm_|^(ref|fbclid|gclid|yclid)$/i.test(k)) u.searchParams.delete(k)
  u.searchParams.sort()
  return host+path+u.search
}
export function validateTargets(value) {
  if(!Array.isArray(value)||value.length>12) throw Error('До 12 адресов соцсетей')
  return [...new Set(value.map(item=>{
    if(typeof item!=='string'||item.length>512) throw Error('Неверный адрес')
    const u=new URL(item)
    if(!socialHost.test(u.hostname)||u.username||u.password||u.port||!/^https?:$/.test(u.protocol)||u.hash||(!u.pathname.slice(1)&&!u.search)) throw Error('Нужна ссылка на страницу соцсети')
    return u.href
  }))]
}
async function socialCheck(links,targets,get) {
  const expected=new Map(targets.map(url=>[identity(url),url]))
  const found=new Set()
  const results=[]
  const limit=24
  const deadline=AbortSignal.timeout(10000)
  const queue=links.slice(0,limit)
  async function worker(){
    while(queue.length){
      const url=queue.shift()
      const key=identity(url)
      if(expected.has(key)) found.add(key)
      let status=0, finalUrl='', note='', level='warn'
      try{
        const page=await get(url,'GET',AbortSignal.any([deadline,AbortSignal.timeout(5000)]))
        status=page.status
        finalUrl=page.url.href
        const finalKey=identity(finalUrl)
        if(expected.has(finalKey)) found.add(finalKey)
        const title=text(page.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1])||''
        if([404,410].includes(status)||/страница (не найдена|удалена)|page not found|account suspended/i.test(title)){
          level='bad';note='Страница не найдена'
        }else if(status<200||status>=300||/captcha|access denied|just a moment|sign in|log in|вход |авторизаци|проверка браузера/i.test(title)||/\/(login|auth|captcha|signin)(\/|$)/i.test(page.url.pathname)||!page.html.trim()){
          note='Доступ ограничен или нужен вход'
        }else if(!expected.size){
          note='Страница отвечает, задайте эталон'
        }else if(!expected.has(finalKey) || (expected.has(key)&&finalKey!==key)){
          level='bad'; note='Другой адрес назначения'
        }else if(!title || /^(telegram(: contact .*)?|вконтакте|instagram|facebook|youtube|vk)$/i.test(title)){
          note='Адрес совпал, профиль не подтверждён'
        }else {level='ok';note='Конечный адрес совпал'}
      }catch{note='Не удалось проверить переход'}
      results.push({url,status,finalUrl,ok:level==='ok',level,note})
    }
  }
  await Promise.all(Array.from({length:4},worker))
  const partial=links.length>limit
  if(!partial) for(const [key,url] of expected) if(!found.has(key)){
    const unknown=results.some(r=>!r.finalUrl)
    results.push({url,status:0,ok:false,level:unknown?'warn':'bad',note:unknown?'Переход не подтверждён':'Ожидаемая ссылка не найдена в HTML'})
  }
  return {links,results,partial}
}
export async function runInspection(site,get) {
  let data
  try { data=await inspectSite(site.url,get,site.targets||[]) }
  catch {data={ok:false,error:'Не удалось загрузить страницу'}}
  const problems=[], warnings=[]
  if(!data.ok) problems.push(data.httpStatus?'HTTP '+data.httpStatus:data.error)
  const broken=data.links?.checked.filter(l=>!l.ok).length
  if(broken) warnings.push('Ссылки требуют проверки ('+broken+')')
  for(const r of data.social?.results||[]) if(!r.ok) (r.level==='bad'?problems:warnings).push(r.note+' · '+new URL(r.url).hostname)
  if(data.social?.partial) warnings.push('Проверены первые 24 ссылки на соцсети')
  const last={at:new Date().toISOString(),level:problems.length?'bad':warnings.length?'warn':'ok',
    http:data.httpStatus||0,notes:[...new Set([...problems,...warnings])].slice(0,8),social:data.social?.links.length||0}
  return {...data,last}
}

export async function inspectSite(url, get=fetchPage, targets=[]) {
  const start=performance.now()
  const page=await get(url,'GET',AbortSignal.timeout(13000))
  const ms=Math.round(performance.now()-start)
  const html=page.html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'')
  const meta=(html.match(/<meta\b[^>]*>/gi)||[]).find(tag=>attribute(tag,'name').toLowerCase()==='description')
  const h1s=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)]
  const links=new Set(), socials=new Set()
  for(const [anchor] of html.matchAll(/<a\b[^>]*>/gi)){
    const href=attribute(anchor,'href').replaceAll('&amp;','&')
    if(!href || href.startsWith('#')) continue
    try {
      const target=new URL(href,page.url)
      if (target.username || target.password || target.href.length>2048 || !['https:','http:'].includes(target.protocol)) continue
      target.hash=''
      if(target.hostname===page.url.hostname) links.add(target.href)
      if(socialHost.test(target.hostname)) socials.add(target.href)
    }catch { /* Invalid hyperlink */ }
  }
  const probe=async link=>{
    try {
      const {status}=await get(link,'HEAD',AbortSignal.timeout(4500))
      return {url:link,status,ok:status>=200 && status<400}
    } catch {return {url:link,status:0,ok:false}}
  }
  const [checked,social]=await Promise.all([
    Promise.all([...links].slice(0,12).map(probe)),socialCheck([...socials],targets,get)
  ])
  return {
    ok:page.status>=200 && page.status<400,httpStatus:page.status,ms,bytes:page.bytes,
    meta:{title:text(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]),description:meta?text(attribute(meta,'content')):null,h1:text(h1s[0]?.[1]),h1Count:h1s.length},
    forms:{count:(html.match(/<form\b/gi)||[]).length,hasAmoCRM:/amocrm|amoforms|kommo/i.test(page.html)},
    links:{total:links.size,internalCount:links.size,checked},social,
    images:{count:(html.match(/<img\b/gi)||[]).length}
  }
}
