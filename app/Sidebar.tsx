'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/dashboard', label: 'Дашборд', icon: '📈' },
  { href: '/checker', label: 'Проверка сайтов', icon: '🔍' },
]

export default function Sidebar({ handleLogout }: { handleLogout?: () => void }) {
  const pathname = usePathname()
  const [owner,setOwner]=useState(false)
  useEffect(()=>{
    let current=true
    fetch('/api/team',{cache:'no-store'}).then(r=>r.json()).then(data=>{
      if(current)setOwner(data.admin===true)
    }).catch(()=>{})
    return ()=>{current=false}
  },[])
  const area=pathname.startsWith('/maps')?'/maps':pathname.startsWith('/dda')?'/dda':''
  const inBfl = !area && pathname!=='/settings'
  if (pathname === '/login') return null

  return (
    <>
      <style>{`
        .admin-brand {display:flex;align-items:center;gap:12px}
        .settings-gear {display:grid;place-items:center;width:34px;height:34px;color:#b8c8ee;border:1px solid #364665;border-radius:10px;background:#182641}
        .settings-gear:hover,.settings-gear:focus-visible {color:white;background:#364981}

        /* ── 1. Фон сайдбара: плавный сдвиг градиента (shimmer цвета) ── */
        @keyframes bgShimmer {
          0%   { background-position: 0% 50% }
          50%  { background-position: 100% 50% }
          100% { background-position: 0% 50% }
        }

        /* ── 2. Луч света, проходящий по сайдбару сверху вниз ── */
        @keyframes lightBeam {
          0%   { top: -80%; opacity: 0; }
          5%   { opacity: 1; }
          95%  { opacity: 1; }
          100% { top: 110%; opacity: 0; }
        }

        /* ── 3. Плавающие блики (орбы) ── */
        @keyframes float1 {
          0%, 100% { transform: translate(0px,  0px)   scale(1);    opacity: 0.18; }
          33%      { transform: translate(20px, -30px)  scale(1.1);  opacity: 0.30; }
          66%      { transform: translate(-15px, 20px)  scale(0.9);  opacity: 0.12; }
        }
        @keyframes float2 {
          0%, 100% { transform: translate(0px,  0px)   scale(1);    opacity: 0.12; }
          33%      { transform: translate(-25px, 20px)  scale(1.2);  opacity: 0.24; }
          66%      { transform: translate(20px, -15px)  scale(0.85); opacity: 0.16; }
        }
        @keyframes float3 {
          0%, 100% { transform: translate(0px, 0px)  scale(1);    opacity: 0.14; }
          50%      { transform: translate(15px, 25px) scale(1.15); opacity: 0.26; }
        }

        /* ── Стили ссылок ── */
        .sidebar-link-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 14px;
          margin: 2px 0;
          border-radius: 8px;
          text-decoration: none;
          font-size: 14px;
          transition: all 0.2s;
          position: relative;
          z-index: 1;
        }
        .sidebar-link-item:hover {
          background: rgba(255,255,255,0.1) !important;
        }
      `}</style>

      <div className="admin-sidebar" style={{
        width: '260px',
        minHeight: '100vh',
        position: 'fixed',
        top: 0, left: 0, bottom: 0,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        /* Увеличенный background-size обязателен для bgShimmer */
        background: 'linear-gradient(160deg, #0d1424 0%, #1a1040 25%, #0f2040 50%, #1e1b4b 75%, #0d1424 100%)',
        backgroundSize: '300% 300%',
        animation: 'bgShimmer 10s ease-in-out infinite',
      }}>

        {/* ── Орб 1: синий (верх-лево) ── */}
        <div style={{
          position: 'absolute', top: '-60px', left: '-40px',
          width: '220px', height: '220px', borderRadius: '50%',
          background: 'radial-gradient(circle, #3b82f6 0%, transparent 70%)',
          animation: 'float1 8s ease-in-out infinite',
          pointerEvents: 'none',
        }} />

        {/* ── Орб 2: фиолетовый (середина-право) ── */}
        <div style={{
          position: 'absolute', top: '30%', right: '-60px',
          width: '180px', height: '180px', borderRadius: '50%',
          background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)',
          animation: 'float2 10s ease-in-out infinite',
          pointerEvents: 'none',
        }} />

        {/* ── Орб 3: голубой (низ-лево) ── */}
        <div style={{
          position: 'absolute', bottom: '15%', left: '-30px',
          width: '160px', height: '160px', borderRadius: '50%',
          background: 'radial-gradient(circle, #0ea5e9 0%, transparent 70%)',
          animation: 'float3 12s ease-in-out infinite',
          pointerEvents: 'none',
        }} />

        {/* ── Орб 4: индиго (низ-право) ── */}
        <div style={{
          position: 'absolute', bottom: '-40px', right: '-20px',
          width: '200px', height: '200px', borderRadius: '50%',
          background: 'radial-gradient(circle, #4f46e5 0%, transparent 70%)',
          animation: 'float1 9s ease-in-out infinite reverse',
          pointerEvents: 'none',
        }} />

        {/* ── Луч света: диагональная полоса, ползёт сверху вниз ── */}
        <div style={{
          position: 'absolute',
          top: '-80%',
          left: '-20%',
          width: '140%',
          height: '30%',
          background: 'linear-gradient(to bottom, transparent 0%, rgba(148,130,255,0.07) 40%, rgba(99,102,241,0.12) 50%, rgba(148,130,255,0.07) 60%, transparent 100%)',
          transform: 'skewY(-8deg)',
          animation: 'lightBeam 7s ease-in-out infinite',
          pointerEvents: 'none',
          zIndex: 0,
        }} />

        {/* ── Второй луч, сдвинут по времени ── */}
        <div style={{
          position: 'absolute',
          top: '-80%',
          left: '-20%',
          width: '140%',
          height: '20%',
          background: 'linear-gradient(to bottom, transparent 0%, rgba(56,189,248,0.06) 50%, transparent 100%)',
          transform: 'skewY(-8deg)',
          animation: 'lightBeam 7s ease-in-out infinite 3.5s',
          pointerEvents: 'none',
          zIndex: 0,
        }} />

        {/* ── Линия-разделитель справа ── */}
        <div style={{
          position: 'absolute', top: 0, right: 0, bottom: 0,
          width: '1px',
          background: 'linear-gradient(to bottom, transparent, rgba(99,102,241,0.4), transparent)',
        }} />

        {/* ── Логотип ── */}
        <div className="admin-brand" style={{ padding: '24px 20px 16px', position: 'relative', zIndex: 1 }}>
          <h1 style={{ fontSize: '22px', fontWeight: 'bold', color: '#f1f5f9', margin: 0 }}>📊 AI Admin</h1>
          {owner && <a href="http://127.0.0.1:48162/settings" target="_blank" rel="noreferrer" aria-label="Настройки Telegram на Mac" title="Настройки Telegram на Mac" className="settings-gear">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="M10 2h4l.6 2.4 2 .9 2.2-1.2 2.9 3-1.3 2.2.8 2.1 2.1.6v3l-2.6.6-.9 1.8.9 2.1-2.8 2.3-2-1.4-2 .6-.6 2h-3.2l-.6-2.4-2-.9-2.2 1.2-2.8-3 1.3-2.1-.8-2.2L1 13v-3l2.5-.6.9-2-1-2 2.9-2.2 2 1.4 1.2-.5Z"/><circle cx="12" cy="12" r="3.6"/></svg>
          </a>}
        </div>

        {/* ── Навигация ── */}
        <nav style={{ padding: '8px', flex: 1, position: 'relative', zIndex: 1 }}>
          <div className="admin-groups" aria-label="Разделы">
            {[
              { label:'БФЛ', href:'/dashboard', active:inBfl },
              { label:'Карты', href:'/maps', active:area==='/maps' },
              { label:'DDA', href:'/dda', active:area==='/dda' },
            ].map(group => <Link href={group.href} key={group.label} aria-current={group.active?'true':undefined}>
              {group.label}
            </Link>)}
          </div>
          {<div className="admin-subnav">
          {links.map(item => {
            const link = !area ? item : {...item,href:item.href==='/dashboard'?area:area+'/checker'}
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className="sidebar-link-item"
                style={{
                  fontWeight: active ? '600' : '400',
                  background: active ? 'rgba(59,130,246,0.25)' : 'transparent',
                  color: active ? 'white' : '#cbd5e1',
                  boxShadow: active ? 'inset 0 0 0 1px rgba(99,102,241,0.4)' : 'none',
                }}
              >
                <span style={{ fontSize: '18px' }}>{link.icon}</span>
                {link.label}
              </Link>
            )
          })}
          </div>}
        </nav>

        {/* ── Кнопка выхода ── */}
        <div className="admin-logout" style={{ padding: '16px', position: 'relative', zIndex: 1 }}>
          {handleLogout ? <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '10px',
              background: 'rgba(239,68,68,0.15)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '8px',
              color: '#fca5a5',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'all 0.2s',
            }}
            onMouseOver={e => {
              e.currentTarget.style.background = 'rgba(239,68,68,0.25)'
              e.currentTarget.style.borderColor = 'rgba(239,68,68,0.5)'
            }}
            onMouseOut={e => {
              e.currentTarget.style.background = 'rgba(239,68,68,0.15)'
              e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)'
            }}
          >
            🚪 Выйти
          </button> : <span style={{color:'#a5b4fc',fontSize:13}}>Локальная версия</span>}
        </div>
      </div>
    </>
  )
}
