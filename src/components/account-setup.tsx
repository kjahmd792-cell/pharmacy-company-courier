import { useState, type FormEvent } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { useServerFn } from "@tanstack/react-start"
import { ArrowLeft, Building2, KeyRound, LogOut, Pill, Store } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { completePharmacyRegistration } from "@/lib/pharmacy.functions"
import { createCompany, redeemCompanyInvite } from "@/lib/account.functions"

type Choice = "pharmacy" | "company" | "invite"

export function AccountSetup() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const savePharmacy = useServerFn(completePharmacyRegistration)
  const saveCompany = useServerFn(createCompany)
  const redeem = useServerFn(redeemCompanyInvite)
  const [choice, setChoice] = useState<Choice>("pharmacy")
  const [f, setF] = useState({ pharmacyName: "", contactName: "", phone: "", region: "", licenseNumber: "", companyName: "", code: "", fullName: "" })
  const [error, setError] = useState("")
  const [isBusy, setIsBusy] = useState(false)
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF((c) => ({ ...c, [key]: e.target.value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsBusy(true)
    try {
      const result = choice === "pharmacy"
        ? await savePharmacy({ data: { pharmacyName: f.pharmacyName, contactName: f.contactName, phone: f.phone, region: f.region, licenseNumber: f.licenseNumber } })
        : choice === "company"
          ? await saveCompany({ data: { name: f.companyName } })
          : await redeem({ data: { code: f.code, fullName: f.fullName, phone: f.phone } })
      if (!result.ok) { setError(result.error); return }
      queryClient.removeQueries({ queryKey: ["my-account"] })
      navigate({ to: "/account", replace: true })
    } catch {
      setError("تعذر إتمام العملية الآن. حاول مرة أخرى.")
    } finally {
      setIsBusy(false)
    }
  }

  async function signOut() {
    await queryClient.cancelQueries()
    queryClient.clear()
    await supabase.auth.signOut()
    navigate({ to: "/sign-in", replace: true })
  }

  const options: Array<{ id: Choice; label: string; hint: string; icon: typeof Store }> = [
    { id: "pharmacy", label: "صيدلية", hint: "اطلب من الكتالوج وتابع طلباتك", icon: Store },
    { id: "company", label: "شركة توزيع جديدة", hint: "تصبح مالك الشركة وتدعو فريقك", icon: Building2 },
    { id: "invite", label: "لدي رمز دعوة", hint: "موظف أو مندوب في شركة قائمة", icon: KeyRound },
  ]

  return (
    <main className="auth-page">
      <section className="auth-form-panel" aria-labelledby="setup-title">
        <div className="auth-form-card">
          <div className="auth-brand"><span className="auth-brand-mark"><Pill aria-hidden="true" /></span><span><strong>الشاعر</strong><small>إعداد الحساب</small></span></div>
          <div className="auth-heading"><span className="auth-kicker">خطوة أخيرة</span><h1 id="setup-title">ما نوع حسابك؟</h1><p>اختر مرة واحدة، وبعدها ستدخل مباشرة إلى تطبيقك.</p></div>
          <div className="account-choices" role="radiogroup" aria-label="نوع الحساب">
            {options.map((o) => { const Icon = o.icon; return (
              <button key={o.id} type="button" role="radio" aria-checked={choice === o.id} className={choice === o.id ? "account-choice active" : "account-choice"} onClick={() => { setChoice(o.id); setError("") }}>
                <Icon aria-hidden="true" /><span><strong>{o.label}</strong><small>{o.hint}</small></span>
              </button>) })}
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            {choice === "pharmacy" && <div className="auth-profile-grid">
              <label className="auth-field auth-field-wide">اسم الصيدلية<input required minLength={2} maxLength={100} value={f.pharmacyName} onChange={set("pharmacyName")} /></label>
              <label className="auth-field">مسؤول التواصل<input required minLength={2} maxLength={80} value={f.contactName} onChange={set("contactName")} /></label>
              <label className="auth-field">رقم التواصل<input required type="tel" minLength={7} maxLength={24} dir="ltr" value={f.phone} onChange={set("phone")} /></label>
              <label className="auth-field">المنطقة<input required minLength={2} maxLength={60} value={f.region} onChange={set("region")} /></label>
              <label className="auth-field">رقم الترخيص<input required minLength={4} maxLength={48} value={f.licenseNumber} onChange={set("licenseNumber")} /></label>
            </div>}
            {choice === "company" && <label className="auth-field">اسم الشركة<input required minLength={2} maxLength={100} value={f.companyName} onChange={set("companyName")} /></label>}
            {choice === "invite" && <>
              <label className="auth-field">رمز الدعوة<input required minLength={6} maxLength={20} dir="ltr" value={f.code} onChange={set("code")} /></label>
              <label className="auth-field">الاسم الكامل<input minLength={2} maxLength={120} value={f.fullName} onChange={set("fullName")} /></label>
              <label className="auth-field">رقم الجوال<input type="tel" minLength={7} maxLength={30} dir="ltr" value={f.phone} onChange={set("phone")} /></label>
              <small className="auth-hint">الاسم ورقم الجوال مطلوبان للمناديب.</small>
            </>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={isBusy}>{isBusy ? "جارٍ الحفظ..." : "متابعة"}<ArrowLeft aria-hidden="true" /></button>
            <button type="button" className="auth-link-button" onClick={signOut}><LogOut aria-hidden="true" /> تسجيل الخروج</button>
          </form>
        </div>
      </section>
    </main>
  )
}
