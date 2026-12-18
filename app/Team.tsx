'use client'
import {createClient} from '@/lib/supabase/client'
import {useEffect,useState} from 'react'

type Status = {admin?:boolean; pending?:boolean; expired?:boolean; shared?:boolean; member?:string; code?:string}
export default function Team(){
  const [state,setState] = useState<Status>()
  const [value,setValue] = useState('')
  const [needsPassword,setNeedsPassword]=useState(false)
  const [password,setPassword]=useState('')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  async function run(method:string){
    setBusy(true)
    setMessage('')
    try {
      const r=await fetch('/api/team',{method,cache:'no-store',...(method==='GET'?{}:{
        headers:{'Content-Type':'application/json'},body:JSON.stringify({email:value.trim(),code:value.trim()})
      })})
      if(!r.ok) throw Error()
      setState(await r.json())
      setValue('')
      if(method==='PATCH'){
        sessionStorage.removeItem('bfl-invite')
        location.assign('/checker')
      }
    }catch{
      setMessage(method==='PATCH'?'Проверьте почту аккаунта и код. Возможно, приглашение уже использовано или истекло.':'Не удалось обновить доступ. Обновите страницу.')
    }finally{setBusy(false)}
  }
  useEffect(()=>{
    const timer=setTimeout(()=>{
      setValue(sessionStorage.getItem('bfl-invite') || '')
      void run('GET')
      void createClient().auth.getUser().then(({data:{user}})=>{
        if(user?.invited_at && !user.user_metadata.password_setup) setNeedsPassword(true)
      })
    },0)
    return ()=>clearTimeout(timer)
    // Initial load has no request body.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  const style={width:'100%',maxWidth:480,padding:10,borderRadius:8,border:'1px solid #475569',background:'#0f172a',color:'white'}
  const link=state?.code ? location.origin+'/login#invite='+state.code : ''
  if(!state && !message) return null
  return <section style={{marginTop:22,padding:20,borderRadius:12,border:'1px solid #334155',background:'#10192d',display:'grid',justifyItems:'start',gap:12,color:'#cbd5e1',fontSize:14}}>
    <h2 style={{fontSize:18,color:'white',fontWeight:600}}>Общий доступ · БФЛ</h2>
    {needsPassword && <>
      <p>Задайте личный пароль для следующих входов. Минимум 12 символов.</p>
      <input style={style} type="password" autoComplete="new-password" aria-label="Новый пароль" placeholder="Новый пароль" value={password} onChange={e=>setPassword(e.target.value)}/>
      <button className="btn" disabled={busy || password.length<12} onClick={async()=>{
        setBusy(true)
        const {error}=await createClient().auth.updateUser({password,data:{password_setup:true}})
        setBusy(false)
        if(!error){setPassword('');setNeedsPassword(false)}
        setMessage(error?'Не удалось сохранить пароль. Попробуйте другой пароль.':'Пароль сохранён')
      }}>Сохранить пароль</button>
    </>}
    {state?.admin ? state.member || state.pending ? <>
      <p>{state.member ? 'Полный доступ к сайтам — '+state.member : state.expired ? 'Приглашение истекло. Отмените его, чтобы создать новое.' : 'Ожидаем подключения сотрудника. Ссылка действует 24 часа с момента создания.'}</p>
      {link && <>
        <input aria-label="Ссылка для сотрудника" readOnly style={style} value={link} onFocus={e=>e.target.select()}/>
        <button className="btn" onClick={()=>navigator.clipboard.writeText(link).then(()=>setMessage('Ссылка скопирована'),()=>setMessage('Выделите ссылку и скопируйте вручную'))}>Скопировать ссылку</button>
        <p>Сохраните ссылку до обновления страницы и отправьте лично сотруднику.</p>
      </>}
      <button disabled={busy} style={{color:'#fda4af',cursor:'pointer'}} onClick={()=>{if(confirm('Отозвать доступ к общему списку и отменить приглашение?'))void run('DELETE')}}>{state.member?'Отозвать доступ':'Отменить приглашение'}</button>
    </> : <>
      <p>Сотрудник сможет добавлять, редактировать и удалять сайты, запускать проверки. Управление доступом останется у вас.</p>
      <input type="email" style={style} placeholder="Почта сотрудника" aria-label="Почта сотрудника" value={value} onChange={e=>setValue(e.target.value)}/>
      <button className="btn" disabled={busy || !/^\S+@\S+\.\S+$/.test(value.trim())} onClick={()=>run('POST')}>Создать одноразовую ссылку</button>
    </> : state?.shared ? <p>Вы работаете с общим списком сайтов БФЛ.</p> : state && <>
      <p>При подключении вместо личного списка откроется общий. Личные сайты сохранятся отдельно. Владелец увидит вашу почту.</p>
      <input style={style} placeholder="Код приглашения" aria-label="Код приглашения" value={value} onChange={e=>setValue(e.target.value.split('#invite=').pop() || '')}/>
      <button disabled={busy || !value} className="btn" onClick={()=>run('PATCH')}>Подключиться к БФЛ</button>
    </>}
    <div role="status">{message}</div>
  </section>
}
