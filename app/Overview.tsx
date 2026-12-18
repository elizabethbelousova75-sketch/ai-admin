'use client'
import {useState} from 'react'
import {countDomains} from '../lib/checker-sites'
import {useCheckerSites} from '../lib/use-checker-sites'
import {usePathname} from 'next/navigation'
import Team from './Team'

const labels={bad:'Ошибки',warn:'Проверить',ok:'В порядке',none:'Без проверки'}
const colors={bad:'#fda4af',warn:'#fcd887',ok:'#6ee7c4',none:'#afbfda'}
const date=(at:string)=>new Date(at).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})
export default function Overview(){
  const path=usePathname()
  const bfl=path==='/dashboard'
  const group=bfl?'БФЛ':path==='/maps'?'Карты':'DDA'
  const checker=bfl?'/checker':path+'/checker'
  const {sites,ready,error,refresh}=useCheckerSites()
  const [filter,pick]=useState('all')
  const [query,search]=useState('')
  const ordered=[...sites].sort((a,b)=>(b.last?.at||'').localeCompare(a.last?.at||''))
  const latest=ordered[0]?.last
  const rows=ordered.filter(s=>(filter==='all'||(s.last?.level||'none')===filter)&&[s.name,s.url,s.tag,s.source].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="ov">
    <style>{`
    .ov .guide{margin:18px 0;padding:18px 20px;border:1px solid #2b3958;background:#101a2e;border-radius:14px;font-size:14px;line-height:1.55;color:#bfcee2}
    .ov .guideTop{display:flex;gap:8px 16px;align-items:center;flex-wrap:wrap}
    .ov .guide h2{font-weight:600;font-size:17px;color:#f1f5f9}
    .ov .guideTop span{color:#ffda91;background:#fbbf2414;border-radius:12px;padding:3px 10px;font-size:12px}
    .ov .guide p{margin:9px 0}
    .ov .guide summary{cursor:pointer;color:#abbaff;font-weight:600}
    .ov .plan{display:grid;grid-template-columns:165px 1fr;gap:12px;padding:16px 0;border-block:1px solid #293650;margin:14px 0}
    .ov .plan b{color:#e5edff}
    @media(max-width:600px){.ov .plan{grid-template-columns:1fr;gap:6px}.ov .guide{padding:14px}}
    .ov{color:#f1f5f9;max-width:1480px;margin:auto}
    .ov header,.ov .tools,.ov .stats,.ov .line{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
    .ov header{background:radial-gradient(ellipse at 90% 0%,#312768,transparent 65%),linear-gradient(120deg,#14243e,#14132a);padding:24px;border:1px solid #32385c;border-radius:16px}
    .ov h1{font-size:28px;font-weight:680;letter-spacing:-.6px;margin:4px 0 7px}
    .ov small{display:block;font-size:13px;color:#aabbd4;line-height:1.55}
    .ov .stats{display:grid;grid-template-columns:repeat(5,1fr);margin:18px 0}
    .ov .stats button,.ov .panel{background:#111b30;border:1px solid #26344d;border-radius:14px}
    .ov .stats button{cursor:pointer;text-align:left;padding:16px;color:inherit;font-size:14px}
    .ov .stats button[aria-pressed=true]{border-color:#8892ff;background:#1b2448}
    .ov .stats strong{display:block;font-size:28px;margin-top:5px}
    .ov .tools{padding:19px;gap:10px}
    .ov input{background:#0a1325;border:1px solid #30405c;border-radius:8px;padding:9px 12px;font-size:14px;width:min(100%,300px)}
    .ov .line{display:grid;grid-template-columns:minmax(150px,1.35fr) minmax(130px,1fr) minmax(140px,1fr) 15px;border-top:1px solid #24314a;padding:16px 20px;font-size:14px;overflow-wrap:anywhere;color:inherit}
    .ov .line:hover{background:#1b2844}
    .ov .line b{font-weight:600}
    .ov .line small{margin-top:4px}
    @media(max-width:1050px){.ov .stats{grid-template-columns:repeat(3,1fr);gap:8px}.ov .line{grid-template-columns:1fr 1fr}.ov .line>span:first-child{grid-column:1/-1}.ov .arrow{display:none}}
    @media(max-width:550px){.ov .stats{grid-template-columns:repeat(2,1fr)}.ov .stats button{padding:10px}.ov .stats button:first-child{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center}.ov header{padding:16px}}
    `}</style>
    <header><div><small style={{letterSpacing:1.5,color:'#b5b6ff'}}>{group}　 /　 МОНИТОРИНГ</small>
      <h1>Дашборд</h1>
      <small>{!ready?'Загрузка данных…':latest?'Последняя проверка · '+date(latest.at)+' · '+ordered[0].name:'Проверок пока не было'}</small>
    </div><a className="btn" href={checker}>Проверка сайтов →</a></header>
    {error && <p role="alert" style={{color:'#fda4af'}}>{error}</p>}
    <div className="stats">
      <button aria-pressed={filter==='all'} onClick={()=>pick('all')}>Все адреса<strong>{ready?sites.length:'—'}</strong></button>
      {(Object.keys(labels) as (keyof typeof labels)[]).map(k=><button key={k} aria-pressed={filter===k} onClick={()=>pick(k)}>{labels[k]}<strong style={{color:colors[k]}}>{ready?sites.filter(s=>(s.last?.level||'none')===k).length:'—'}</strong></button>)}
    </div>
    <section className="guide" aria-label="Расписание проверок">
      <div className="guideTop"><h2>Расписание проверок · МСК</h2><span>Сейчас только вручную</span></div>
      <p>Откройте «Проверка сайтов», выберите адрес и нажмите «Проверить сейчас». Бот проверит страницу, внутренние ссылки и соцсети. Для сверки профилей заранее сохраните ожидаемые адреса соцсетей.</p>
      <details>
        <summary>План автоматизации · круглосуточно и ежедневно в 08:00</summary>
        <div className="plan">
          <b>Круглосуточно</b><span>Каждые 15 секунд проверять домен и доступность сайта. Если сбой длится больше минуты, отправить предупреждение в Telegram и записать начало, окончание, длительность и вероятную причину сбоя в журнал.</span>
          <b>Ежедневно в 08:00</b><span>Запустить отправку тестовых заявок через формы сайтов. Проверить поступление, тег и источник в Битрикс24. Ссылку на найденный лид сохранить в отчёте.</span>
          <b>Ежедневно</b><span>Проверять соцсети, вёрстку, срок регистрации домена и SSL-сертификат. Время ещё не выбрано. Проверять орфографию при изменении текста.</span>
        </div>
        <p>Уровень 1 — только диагностика, без автоматических исправлений. По плану в Telegram будут приходить только сообщения о проблемах. Расписание, журнал простоев, Битрикс24 и уведомления пока не подключены.</p>
      </details>
    </section>
    <div className="panel">
      <div className="tools"><div><h2 style={{fontWeight:600,fontSize:18}}>Статус проверок</h2>
      <small>Доменов — {countDomains(sites)} · Московское время</small></div>
      <input type="search" aria-label="Поиск сайтов" placeholder="Сайт, тег или источник" value={query} onChange={e=>search(e.target.value)}/>
      <button style={{color:'#a5b4fc',cursor:'pointer'}} onClick={()=>refresh()}>↻ Обновить</button></div>
      {!rows.length&&ready&&<div style={{textAlign:'center',padding:36,color:'#b1bed4'}}>{sites.length?'Нет совпадений':<><p>В разделе «{group}» пока нет сайтов</p><a href={checker} style={{color:'#abb6ff'}}>Добавить первый сайт →</a></>}</div>}
      {rows.map(s=>{
        const last=s.last,k=last?.level||'none'
        return <a key={s.id} className="line" href={checker+'?site='+s.id}>
          <span><b>{s.name}</b><small>{s.tag||s.source}</small></span>
          <span><b style={{color:colors[k]}}>● {labels[k]}</b><small>{last?.notes.join(' · ')|| (last?'HTTP '+last.http+' · Соцсети — '+last.social:'Запустите проверку')}</small></span>
          <span>{last?date(last.at):'—'}<small>Последняя проверка</small></span><span className="arrow">›</span></a>
      })}
    </div>
    {bfl && <Team/>}
  </div>
}
