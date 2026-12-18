export interface SiteInput { url: string; name: string; tag: string; source: string }
export interface Site extends SiteInput { id: string; targets?:string[]; last?:{at:string;level:'bad'|'ok'|'warn';notes:string[];social:number;http:number} }
export function area(){
  if(typeof window==='undefined')return 'bfl'
  return location.pathname.startsWith('/maps')?'maps':location.pathname.startsWith('/dda')?'dda':'bfl'
}

export function normalizeSite(value: string, label = '', tag = '', sourceName = ''): SiteInput {
  const input = value.trim()
  if (!input || /[\s\\]/.test(input)) throw Error('Укажите корректный адрес сайта')
  const source = /^[a-z]+:\/\//i.test(input) ? input : 'https://' + input
  let url: URL
  try { url = new URL(source) } catch { throw Error('Укажите корректный адрес сайта') }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.') ||
      url.username || url.password || url.href.length > 2048) {
    throw Error('Нужен адрес сайта с http или https без логина и пароля')
  }
  if (label.length > 400 || tag.length > 500 || sourceName.length > 300) throw Error('Слишком длинное название, тег или источник')
  const host = source.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase()
  const suffix = (url.pathname === '/' ? '' : url.pathname) + url.search + url.hash
  return {url: url.href, name: label.trim() || (host + suffix).slice(0, 400), tag: tag.trim(), source: sourceName.trim()}
}

export function parseSites(text: string) {
  const result = new Map<string, SiteInput>()
  const errors: number[] = []
  // Google Sheets quotes values that span more than one line.
  const rows = text.replace(/\r\n?/g, '\n').replace(/(^|\t|\n)"((?:[^"]|"")*)"(?=\t|\n|$)/g,
    (_, sep, cell) => sep + cell.trim().replaceAll('""', '"').replace(/[\t\n]+/g, ' ')).split('\n')
  for (const [index, row] of rows.entries()) {
    if (!row.trim()) continue
    const [url, tag, source, ...extra] = row.split('\t')
    if (index === 0 && /^(сайт с рк|сайт|url|адрес)$/i.test(url.trim())) continue
    try {
      if (extra.some(cell => cell.trim())) throw Error()
      const entry = normalizeSite(url, '', tag, source)
      const previous = result.get(entry.url)
      if (previous?.tag && entry.tag && previous.tag !== entry.tag) throw Error()
      if (previous?.source && entry.source && previous.source !== entry.source) throw Error()
      result.set(entry.url, {...entry, tag:entry.tag || previous?.tag || '', source:entry.source || previous?.source || ''})
    } catch { errors.push(index + 1) }
  }
  if (errors.length) throw Error('Проверьте адреса и теги в строках ' + errors.join(', '))
  if (!result.size) throw Error('Введите адрес сайта')
  if (result.size > 250) throw Error('За один раз можно добавить до 250 адресов')
  return Array.from(result.values())
}

export function countDomains(sites: SiteInput[]) {
  return new Set(sites.map(site => new URL(site.url).hostname)).size
}
