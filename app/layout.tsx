'use client'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar from './Sidebar'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import './globals.css'

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const invite = /^#invite=([a-f0-9]{48})$/.exec(location.hash)
    if (invite) {
      sessionStorage.setItem('bfl-invite', invite[1])
      history.replaceState(null, '', location.pathname)
    }
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      setLoading(false)
      if (!user && pathname !== '/login') router.replace('/login')
      if (user && pathname === '/login') router.replace('/dashboard')
    }
    checkUser()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user && pathname !== '/login') router.replace('/login')
    })
    return () => subscription.unsubscribe()
  }, [pathname])

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '40px', marginBottom: '16px' }}>⏳</div>
        <p style={{ color: '#64748b' }}>Загрузка...</p>
      </div>
    </div>
  )

  if (!user && pathname !== '/login') return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '40px', marginBottom: '16px' }}>🔐</div>
        <p style={{ color: '#64748b' }}>Перенаправление...</p>
      </div>
    </div>
  )

  return <>{children}</>
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body style={{ margin: 0, background: '#0a0f1e', color: '#e2e8f0', fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif' }}>
        <AuthGuard>
          <LayoutContent>{children}</LayoutContent>
        </AuthGuard>
      </body>
    </html>
  )
}

function LayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isLogin = pathname === '/login'
  const router = useRouter()
  const handleLogout = async () => {
    await createClient().auth.signOut()
    router.replace('/login')
  }

  return (
    <>
      {!isLogin && <Sidebar handleLogout={handleLogout} />}
      <div className={isLogin ? undefined : 'admin-content'} style={{
        marginLeft: isLogin ? '0' : '260px',
        minHeight: '100vh',
        padding: isLogin ? '0' : '28px',
        background: '#0a0f1e',
      }}>
        {children}
      </div>
    </>
  )
}
