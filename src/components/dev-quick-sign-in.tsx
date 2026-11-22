import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { useServerFn } from "@tanstack/react-start"
import { FlaskConical, Store, Truck } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { devAccounts, type DevAccountKey } from "@/lib/dev-accounts"
import { devQuickSignIn } from "@/lib/dev-sign-in.functions"

const buttons: Array<{ key: DevAccountKey; label: string; icon: typeof Store }> = [
  { key: "pharmacy", label: "دخول كصيدلية تجريبية", icon: Store },
  { key: "driver", label: "دخول كمندوب تجريبي", icon: Truck },
]

// Rendered only in development builds; the published app never shows it.
export function DevQuickSignIn() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const requestSignIn = useServerFn(devQuickSignIn)
  const [busy, setBusy] = useState<DevAccountKey | null>(null)
  const [error, setError] = useState("")

  if (!import.meta.env.DEV) return null

  async function signIn(key: DevAccountKey) {
    setError("")
    setBusy(key)
    try {
      const result = await requestSignIn({ data: { account: key } })
      if (!result.ok) { setError(result.error); return }
      const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: result.tokenHash, type: "email" })
      if (verifyError) { setError("تعذر تسجيل الدخول التجريبي."); return }
      queryClient.removeQueries({ queryKey: ["pharmacy-portal"] })
      queryClient.removeQueries({ queryKey: ["driver-portal"] })
      navigate({ to: devAccounts[key].redirectTo, replace: true })
    } catch {
      setError("تعذر تسجيل الدخول التجريبي.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="dev-signin" role="group" aria-label="دخول تجريبي">
      <p className="dev-signin-title"><FlaskConical aria-hidden="true" /> دخول تجريبي · بيئة التطوير فقط</p>
      <div className="dev-signin-buttons">
        {buttons.map(({ key, label, icon: Icon }) => (
          <button key={key} type="button" className="dev-signin-button" disabled={busy !== null} onClick={() => signIn(key)}>
            <Icon aria-hidden="true" /> {busy === key ? "جارٍ الدخول..." : label}
          </button>
        ))}
      </div>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </div>
  )
}
