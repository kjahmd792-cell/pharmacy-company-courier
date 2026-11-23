import { useEffect, useState, type FormEvent } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { ArrowLeft, MailCheck, Pill } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { lovable } from "@/integrations/lovable/index"

type Props = { mode: "sign-in" | "sign-up" }

const googleLogo = <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>

export function AuthForm({ mode }: Props) {
  const navigate = useNavigate()
  const isSignIn = mode === "sign-in"
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isBusy, setIsBusy] = useState(false)
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false)

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) navigate({ to: "/account", replace: true })
    })
    return () => { active = false }
  }, [navigate])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsBusy(true)
    try {
      if (isSignIn) {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (signInError) {
          setError(signInError.message.toLowerCase().includes("not confirmed")
            ? "أكّد بريدك الإلكتروني أولًا من الرابط المرسل إليك، ثم سجّل الدخول."
            : "تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.")
          return
        }
        navigate({ to: "/account", replace: true })
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/sign-in` } })
        if (signUpError) { setError("تعذر إنشاء الحساب. تحقق من البيانات أو جرّب تسجيل الدخول."); return }
        if (!data.session) { setAwaitingConfirmation(true); return }
        navigate({ to: "/account", replace: true })
      }
    } catch {
      setError("تعذر إتمام العملية الآن. حاول مرة أخرى.")
    } finally {
      setIsBusy(false)
    }
  }

  async function signInWithGoogle() {
    setError("")
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/sign-in` })
    if (result.error) { setError("تعذر الدخول بحساب Google."); return }
    if (result.redirected) return
    navigate({ to: "/account", replace: true })
  }

  return (
    <main className="auth-page">
      <section className="auth-form-panel" aria-labelledby="auth-title">
        <div className="auth-form-card">
          <Link className="auth-brand" to="/" aria-label="الشاعر للتوزيع الدوائي">
            <span className="auth-brand-mark"><Pill aria-hidden="true" /></span>
            <span><strong>الشاعر</strong><small>للتوزيع الدوائي</small></span>
          </Link>
          <div className="auth-heading">
            <span className="auth-kicker">شركات · صيدليات · مناديب</span>
            <h1 id="auth-title">{isSignIn ? "تسجيل الدخول" : "إنشاء حساب جديد"}</h1>
            <p>{isSignIn ? "ادخل بحسابك وسننقلك تلقائيًا إلى تطبيقك." : "بعد تأكيد بريدك تختار: تسجيل صيدلية، أو إنشاء شركة، أو الانضمام برمز دعوة."}</p>
          </div>
          {awaitingConfirmation ? (
            <div className="auth-confirmation" role="status">
              <MailCheck aria-hidden="true" />
              <p><strong>تحقق من بريدك الإلكتروني</strong>أرسلنا رابط تأكيد إلى <span dir="ltr">{email.trim()}</span>. افتحه ثم سجّل الدخول.</p>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <button type="button" className="google-button" onClick={signInWithGoogle}>{googleLogo}<span>{isSignIn ? "Sign in with Google" : "Sign up with Google"}</span></button>
              <div className="auth-divider"><span>أو بالبريد الإلكتروني</span></div>
              <label className="auth-field">البريد الإلكتروني<input required type="email" maxLength={254} autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <label className="auth-field">كلمة المرور<input required type="password" minLength={8} maxLength={128} autoComplete={isSignIn ? "current-password" : "new-password"} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={isBusy}>{isBusy ? "جارٍ التحميل..." : isSignIn ? "تسجيل الدخول" : "إنشاء الحساب"}<ArrowLeft aria-hidden="true" /></button>
              {isSignIn && <p className="auth-forgot"><Link to="/forgot-password">نسيت كلمة المرور؟</Link></p>}
              <p className="auth-switch">{isSignIn ? "ليس لديك حساب؟ " : "لديك حساب؟ "}<Link to={isSignIn ? "/sign-up" : "/sign-in"}>{isSignIn ? "أنشئ حسابًا" : "سجّل الدخول"}</Link></p>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
