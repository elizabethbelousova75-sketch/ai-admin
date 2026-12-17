'use client'

import { useState } from 'react'
import { normalizeSite, parseSites, type Site, type SiteInput } from '@/lib/checker-sites'
import type { useCheckerSites } from '@/lib/use-checker-sites'

type EntryProps = {
  list: ReturnType<typeof useCheckerSites>
  onAdded: (site: Site) => void
}

export default function SiteEntry({list, onAdded}: EntryProps) {
  const [bulk, setBulk] = useState(false)
  const [url, setUrl] = useState('')
  const [tag, setTag] = useState('')
  const [source, setSource] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const {ready, saving, add, pending, sites} = list

  async function submit(local?: SiteInput[]) {
    setError('')
    setMessage('')
    try {
      const entries = local || (bulk ? parseSites(text) : [normalizeSite(url, '', tag, source)])
      const known = new Map(sites.map(site => [site.url, site]))
      const additions = entries.filter(entry => !known.has(entry.url))
      if (!additions.length) {
        setMessage(entries.length === 1 ? 'Этот адрес уже в списке' : 'Все адреса уже в списке')
        const found = known.get(entries[0].url)
        if (found) onAdded(found)
        return
      }
      const result = await add(additions)
      if (!result) return
      const saved = new Map(result.map(site => [site.url, site]))
      const first = saved.get(additions[0].url)
      if (!first || additions.some(entry => !saved.has(entry.url))) {
        setError('Часть адресов не найдена после сохранения. Проверьте список.')
        return
      }
      if (!local) {
        if (bulk) setText('')
        else {setUrl(''); setTag(''); setSource('')}
        setBulk(false)
      }
      setMessage('Добавлено адресов — ' + additions.length +
        (entries.length > additions.length ? '. Уже в списке — ' + (entries.length - additions.length) : ''))
      onAdded(first)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось добавить адреса')
    }
  }

  return <section className="ch-card" style={{marginBottom:22}}>
    <div className="orb1" />
    <div style={{position:'relative', zIndex:1}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,marginBottom:14}}>
        <h2 style={{fontSize:16,color:'#f1f5f9',fontWeight:600}}>{bulk ? 'Импорт из таблицы' : 'Добавить сайт'}</h2>
        <button type="button" className="ch-link" disabled={saving}
          onClick={()=>{ setBulk(!bulk); setError(''); setMessage('') }}>
          {bulk ? 'По одному' : 'Импорт из таблицы'}
        </button>
      </div>
      <form onSubmit={e=>{e.preventDefault();void submit()}} style={{display:'flex',flexWrap:'wrap',gap:10,alignItems:'stretch'}}>
        {bulk ? <>
          <p style={{color:'#b2bed1',fontSize:14,lineHeight:1.5,flexBasis:'100%'}}>
            Вставьте из таблицы столбцы «Адрес», «Тег» и «Источник». Обязателен только адрес. Для каждого адреса нужна отдельная строка. Повторы пропустим.
          </p>
          <textarea className="ch-input" style={{flexBasis:'100%',minWidth:0,resize:'vertical'}} rows={6}
            aria-label="Адреса и теги" placeholder="https://example.com/    Тег заявки    Источник"
            value={text} onChange={e=>setText(e.target.value)} disabled={saving} required />
        </> : <>
          <input className="ch-input" style={{flex:'2 1 240px',minWidth:0}} placeholder="https://example.com"
            aria-label="Адрес сайта" value={url} onChange={e=>setUrl(e.target.value)} disabled={saving} required />
          <input className="ch-input" style={{flex:'1 1 210px',minWidth:0}} placeholder="Тег заявки"
            aria-label="Тег заявки" value={tag} maxLength={500} onChange={e=>setTag(e.target.value)} disabled={saving} />
          <input className="ch-input" style={{flex:'1 1 150px',minWidth:0}} placeholder="Источник"
            aria-label="Источник" value={source} maxLength={300} onChange={e=>setSource(e.target.value)} disabled={saving} />
        </>}
        <button type="submit" className="ch-btn" disabled={!ready || saving}>{saving?'Сохраняю…':bulk?'Добавить в аккаунт':'+ Добавить'}</button>
      </form>
      {ready && pending.length>0 && <div style={{marginTop:16,fontSize:14,lineHeight:1.5}}>
        В этом браузере остались адреса вне аккаунта — {pending.length}.{' '}
        <button className="ch-link" disabled={saving} onClick={()=>void submit(pending.slice(0,250))}>Добавить их в аккаунт</button>
      </div>}
      {error && <p role="alert" style={{color:'#fda4af',marginTop:12,fontSize:14}}>{error}</p>}
      {message && <p role="status" style={{color:'#6ee7b7',marginTop:12,fontSize:14}}>{message}</p>}
      {list.error && <div role="alert" style={{color:'#fda4af',marginTop:12,fontSize:14}}>{list.error}{' '}
        <button className="ch-link" onClick={()=>void list.refresh()}>Обновить список</button>
      </div>}
    </div>
  </section>
}
