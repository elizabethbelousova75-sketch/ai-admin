'use client'
import {area} from './checker-sites'
import { useCallback, useEffect, useRef, useState } from 'react'
import { normalizeSite, type Site, type SiteInput } from './checker-sites'
import { loadSites, insertSites, deleteSite, updateSite } from './checker-store'

function localList(): SiteInput[] {
  const list: SiteInput[] = []
  try {
    const saved = JSON.parse(localStorage.getItem('checker-sites') || '[]')
    if (Array.isArray(saved)) for (const entry of saved) {
      try { list.push(normalizeSite(entry.url, entry.name, entry.tag, entry.source)) } catch { /* Keep original data intact. */ }
    }
  } catch { /* Browser storage is optional. */ }
  return list
}

export function useCheckerSites() {
  const [sites, setSites] = useState<Site[]>([])
  const [local, setLocal] = useState<SiteInput[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const lock = useRef(false)
  const request = useRef(0)
  const refresh = useCallback(async () => {
    if (lock.current) return
    const sequence = ++request.current
    try {
      const rows = await loadSites()
      if (sequence !== request.current) return
      setSites(rows)
      setLocal(area()==='bfl'?localList():[])
      setReady(true)
      setError('')
    } catch {
      if (sequence === request.current) setError('Не удалось загрузить список из аккаунта. Повторите попытку.')
    }
  }, [])
  useEffect(() => {
    const start = window.setTimeout(refresh, 0)
    window.addEventListener('focus', refresh)
    return () => { window.clearTimeout(start); window.removeEventListener('focus', refresh) }
  }, [refresh])

  async function save(action: () => Promise<Site[]>) {
    if (!ready || lock.current) return
    request.current++
    lock.current = true
    setSaving(true)
    try {
      const updated = await action()
      setSites(updated)
      setError('')
      return updated
    } catch {
      setError('Не удалось подтвердить изменения. Обновите список и повторите попытку.')
    } finally {
      setSaving(false)
      lock.current = false
    }
  }
  const urls = new Set(sites.map(s => s.url))
  const pending = local.filter(s => !urls.has(s.url))
  return {
    sites, pending, ready, saving, error, refresh,
    add: (items: SiteInput[]) => save(() => insertSites(items)),
    edit: (site: Site, tag: string, source: string, targets:string[]) => save(() => updateSite(site, tag, source,targets)),
    remove: (id: string) => save(() => deleteSite(id)),
  }
}
