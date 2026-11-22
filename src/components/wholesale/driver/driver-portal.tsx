import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useServerFn } from "@tanstack/react-start"
import { useNavigate } from "@tanstack/react-router"
import { supabase } from "@/integrations/supabase/client"
import { completeDriverRegistration, driverCompleteDelivery, type DriverPortalData } from "@/lib/driver.functions"

const money = (cents: number) => `${(cents / 100).toFixed(2)} ر.س`

export function DriverPortal({ data }: { data: DriverPortalData }) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const register = useServerFn(completeDriverRegistration)
  const complete = useServerFn(driverCompleteDelivery)
  const [form, setForm] = useState({ fullName: "", phone: "", vehicle: "" })
  const [amounts, setAmounts] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const refresh = () => qc.invalidateQueries({ queryKey: ["driver-portal"] })

  async function signOut() {
    await qc.cancelQueries()
    qc.clear()
    await supabase.auth.signOut()
    navigate({ to: "/sign-in", replace: true })
  }

  if (!data.profile) {
    return (
      <main className="auth-page" dir="rtl">
        <form
          className="panel auth-card"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            setError("")
            const res = await register({ data: form })
            setBusy(false)
            if (!res.ok) return setError(res.error)
            refresh()
          }}
        >
          <h1>تسجيل حساب مندوب</h1>
          <label>الاسم الكامل<input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
          <label>رقم الجوال<input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label>المركبة<input value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} /></label>
          {error && <p className="form-error">{error}</p>}
          <button className="primary-btn" disabled={busy}>حفظ والمتابعة</button>
        </form>
      </main>
    )
  }

  const pending = data.orders.filter((o) => !o.delivered)
  const done = data.orders.filter((o) => o.delivered)
  return (
    <main className="driver-real" dir="rtl">
      <header className="panel">
        <div>
          <h1>مرحبًا {data.profile.fullName}</h1>
          <p>{data.profile.vehicle || "—"} · {data.profile.phone}</p>
        </div>
        <button className="ghost-btn" onClick={signOut}>تسجيل الخروج</button>
      </header>
      <section className="panel">
        <p>طلبات بانتظار التسليم: {pending.length} · تم تسليمها: {done.length} · المحصّل: {money(done.reduce((s, o) => s + o.paidCents, 0))}</p>
      </section>
      {error && <p className="form-error">{error}</p>}
      {data.orders.length === 0 && <section className="panel"><p>لا توجد طلبات مسندة إليك بعد. ستظهر هنا عندما تسندها الشركة إليك.</p></section>}
      {pending.map((o) => (
        <article key={o.id} className="panel">
          <h2>{o.id} · {o.pharmacy}</h2>
          <p>{o.recipient} · {o.address} · {o.window}</p>
          <p>الإجمالي {money(o.totalCents)} · المتبقي {money(o.totalCents - o.paidCents)}</p>
          <a className="ghost-btn" href={`tel:${o.phone}`}>اتصال</a>
          <label>المبلغ المحصّل
            <input type="number" min="0" step="0.01" value={amounts[o.id] ?? ""} onChange={(e) => setAmounts({ ...amounts, [o.id]: e.target.value })} />
          </label>
          <button
            className="primary-btn"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setError("")
              const paid = Math.round(Number(amounts[o.id] || 0) * 100)
              const res = await complete({ data: { orderId: o.id, paidCents: paid, method: paid > 0 ? "نقدًا" : "لم يتم التحصيل" } })
              setBusy(false)
              if (!res.ok) return setError(res.error)
              refresh()
            }}
          >تأكيد التسليم</button>
        </article>
      ))}
    </main>
  )
}
