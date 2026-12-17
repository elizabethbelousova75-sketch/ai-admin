'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'

function subscribeToSites(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function getSiteCount(): number | null {
  try {
    const sites = JSON.parse(localStorage.getItem('checker-sites') ?? '[]')
    return Array.isArray(sites) ? sites.length : null
  } catch {
    return null
  }
}

export default function DashboardPage() {
  const count = useSyncExternalStore(subscribeToSites, getSiteCount, () => null)

  return (
    <>
      <style>{`
        @keyframes cardFloat1 {
          0%, 100% { transform: translate(0px, 0px) scale(1); opacity: 0.20; }
          33%       { transform: translate(15px, -20px) scale(1.1); opacity: 0.32; }
          66%       { transform: translate(-10px, 14px) scale(0.9); opacity: 0.14; }
        }
        @keyframes cardFloat2 {
          0%, 100% { transform: translate(0px, 0px) scale(1); opacity: 0.16; }
          50%       { transform: translate(-18px, 18px) scale(1.15); opacity: 0.28; }
        }
        @keyframes bgShimmer {
          0%   { background-position: 0% 50% }
          50%  { background-position: 100% 50% }
          100% { background-position: 0% 50% }
        }
        @keyframes dashCardBeam {
          0%   { left: -60%; opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
          100% { left: 120%; opacity: 0; }
        }
        .dash-card {
          position: relative;
          overflow: hidden;
          border-radius: 12px;
          padding: 20px;
          border: 1px solid rgba(99, 102, 241, 0.25);
          background: linear-gradient(135deg, #0d1424 0%, #1a1040 40%, #0f2040 70%, #151030 100%);
          background-size: 300% 300%;
          animation: bgShimmer 10s ease-in-out infinite;
          transition: border-color 0.3s, box-shadow 0.3s;
          margin-bottom: 0;
        }
        .dash-card:hover {
          border-color: rgba(99, 102, 241, 0.55);
          box-shadow: 0 0 28px rgba(59, 130, 246, 0.18);
        }
        .dash-card-orb1 {
          position: absolute;
          top: -40px; right: -40px;
          width: 130px; height: 130px;
          border-radius: 50%;
          pointer-events: none;
        }
        .dash-card-orb2 {
          position: absolute;
          bottom: -30px; left: -30px;
          width: 100px; height: 100px;
          border-radius: 50%;
          pointer-events: none;
        }
        .dash-card-beam {
          position: absolute;
          top: 0; bottom: 0;
          width: 40%;
          background: linear-gradient(to right, transparent, rgba(148,130,255,0.07), transparent);
          transform: skewX(-12deg);
          animation: dashCardBeam 6s ease-in-out infinite;
          pointer-events: none;
        }
      `}</style>

      {/* Заголовок */}
      <div style={{
        background: 'linear-gradient(135deg, #0d1424 0%, #1a1040 50%, #0f2040 100%)',
        backgroundSize: '300% 300%',
        animation: 'bgShimmer 10s ease-in-out infinite',
        border: '1px solid rgba(99,102,241,0.25)',
        borderRadius: '12px',
        padding: '20px 24px',
        marginBottom: '24px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: '-50px', right: '-50px',
          width: '180px', height: '180px', borderRadius: '50%',
          background: 'radial-gradient(circle, #3b82f6 0%, transparent 70%)',
          opacity: 0.2, pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: '-40px', left: '20%',
          width: '140px', height: '140px', borderRadius: '50%',
          background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)',
          opacity: 0.15, pointerEvents: 'none',
        }} />
        <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f1f5f9', position: 'relative', zIndex: 1 }}>
          Дашборд
        </h1>
        <p style={{ color: '#94a3b8', marginTop: '6px', position: 'relative', zIndex: 1 }}>
          Добро пожаловать в AI Admin
        </p>
      </div>

      <section className="dash-card" aria-labelledby="checker-title">
        <div className="dash-card-orb1" style={{
          background: 'radial-gradient(circle, #3b82f6 0%, transparent 70%)',
          animation: 'cardFloat1 8s ease-in-out infinite',
        }} />
        <div className="dash-card-orb2" style={{
          background: 'radial-gradient(circle, #0ea5e9 0%, transparent 70%)',
          animation: 'cardFloat2 11s ease-in-out infinite',
        }} />
        <div className="dash-card-beam" />
        <div style={{
          position: 'relative', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap',
        }}>
          <div>
            <h2 id="checker-title" style={{ fontSize: '20px', fontWeight: 600, color: '#f1f5f9' }}>
              Проверка сайтов
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '8px' }}>
              {count === null ? 'Список сайтов недоступен' : count === 0
                ? 'Добавьте первый сайт, чтобы запустить проверку'
                : <>Сайтов в этом браузере — <strong style={{ color: '#f1f5f9' }}>{count}</strong></>}
            </p>
          </div>
          <Link href="/checker" className="btn">Перейти к проверке →</Link>
        </div>
      </section>
    </>
  )
}
