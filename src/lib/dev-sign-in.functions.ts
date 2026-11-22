import { createServerFn } from "@tanstack/react-start"
import { resolveDevAccount, type DevAccountKey } from "@/lib/dev-accounts"

export type DevSignInResult = { ok: true; tokenHash: string } | { ok: false; error: string }

// Development-only: issues a one-time sign-in token for a fixed test account.
// No password is stored or sent; the published build rejects every call.
export const devQuickSignIn = createServerFn({ method: "POST" })
  .inputValidator((input: { account: DevAccountKey }) => ({ account: input.account }))
  .handler(async ({ data }): Promise<DevSignInResult> => {
    if (!import.meta.env.DEV) return { ok: false, error: "الدخول التجريبي متاح في بيئة التطوير فقط." }
    const account = resolveDevAccount(data.account)
    if (!account) return { ok: false, error: "حساب تجريبي غير معروف." }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server")
    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: account.email })
    const tokenHash = link?.properties?.hashed_token
    if (error || !tokenHash) return { ok: false, error: "تعذر تجهيز الدخول التجريبي." }
    return { ok: true, tokenHash }
  })
