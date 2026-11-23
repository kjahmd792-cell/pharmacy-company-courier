import { useState } from "react"
import { useServerFn } from "@tanstack/react-start"
import { KeyRound } from "lucide-react"
import { createCompanyInvite } from "@/lib/account.functions"
import { SectionCard } from "@/components/wholesale/shared/shared"

const inviteRoles = [
  { id: "inventory", label: "مسؤول المخزون" },
  { id: "orders", label: "مسؤول الطلبات" },
  { id: "dispatcher", label: "مسؤول التوصيل" },
  { id: "driver", label: "مندوب توصيل" },
]

export function CompanyInvitesPanel() {
  const createInvite = useServerFn(createCompanyInvite)
  const [role, setRole] = useState("driver")
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [isBusy, setIsBusy] = useState(false)

  async function generate() {
    setError("")
    setIsBusy(true)
    try {
      const result = await createInvite({ data: { role } })
      if (result.ok) setCode(result.data)
      else setError(result.error)
    } catch {
      setError("تعذر إنشاء الرمز الآن.")
    } finally {
      setIsBusy(false)
    }
  }

  return <SectionCard title="دعوة موظف أو مندوب" description="أنشئ رمزًا وأرسله للشخص. يسجّل حسابًا ثم يختار «لدي رمز دعوة». الرمز يُستخدم مرة واحدة وينتهي بعد 7 أيام.">
    <div className="invite-panel">
      <select aria-label="الدور" value={role} onChange={(e) => { setRole(e.target.value); setCode("") }}>
        {inviteRoles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
      </select>
      <button type="button" className="primary-button" onClick={generate} disabled={isBusy}><KeyRound aria-hidden="true" /> {isBusy ? "جارٍ الإنشاء..." : "إنشاء رمز دعوة"}</button>
      {code && <span className="invite-code" dir="ltr" aria-label="رمز الدعوة">{code}</span>}
    </div>
    {error && <p className="auth-error" role="alert">{error}</p>}
  </SectionCard>
}
