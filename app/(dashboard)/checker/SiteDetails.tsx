'use client'
import {useState} from 'react'
import type { Site } from '@/lib/checker-sites'
import type { useCheckerSites } from '@/lib/use-checker-sites'

export default function SiteDetails({site, list}: {site: Site; list: ReturnType<typeof useCheckerSites>}) {
  const [tag, setTag] = useState(site.tag)
  const [source, setSource] = useState(site.source)
  const changed = tag.trim() !== site.tag || source.trim() !== site.source
  return <form className="ch-card" style={{marginBottom:20}} onSubmit={event=>{
    event.preventDefault()
    if (changed) void list.edit(site,tag.trim(),source.trim())
  }}>
    <div style={{display:'grid', gap:15, position:'relative'}}>
      <label style={{color:'#cbd5e1',fontSize:14}}>Тег заявки
        <input className="ch-input" style={{display:'block',width:'100%',marginTop:7}} maxLength={500}
          placeholder="Введите тег" value={tag} onChange={e=>setTag(e.target.value)} disabled={list.saving} />
      </label>
      <label style={{color:'#cbd5e1',fontSize:14}}>Источник
        <input className="ch-input" style={{display:'block',width:'100%',marginTop:7}} maxLength={300}
          placeholder="Укажите источник" value={source} onChange={e=>setSource(e.target.value)} disabled={list.saving} />
      </label>
      <div style={{display:'flex',alignItems:'center',gap:16,flexWrap:'wrap'}}>
        <button type="submit" className="ch-btn" disabled={!changed || list.saving}>{list.saving?'Сохраняю…':'Сохранить изменения'}</button>
        {changed && <button type="button" className="ch-link" disabled={list.saving} onClick={()=>{setTag(site.tag);setSource(site.source)}}>Отменить</button>}
        {!changed && !list.error && <span role="status" style={{fontSize:13,color:'#86d9bc'}}>✓ Сохранено</span>}
      </div>
    </div>
  </form>
}
