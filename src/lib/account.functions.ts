import { createServerFn } from "@tanstack/react-start"
import { queryOptions } from "@tanstack/react-query"
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware"

export type MemberRole = "owner" | "inventory" | "orders" | "dispatcher" | "driver"
export type Account =
  | { kind: "none"; email: string }
  | { kind: "pharmacy"; name: string; email: string }
  | { kind: "company" | "driver"; companyId: string; companyName: string; memberRole: MemberRole; name: string; email: string }

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }

const messages: Record<string, string> = {
  ACCOUNT_EXISTS: "هذا الحساب مرتبط بالفعل بشركة أو صيدلية.",
  INVALID_CODE: "رمز الدعوة غير صحيح أو مستخدم أو منتهي.",
  INVALID_INPUT: "تحقق من البيانات المدخلة.",
  FORBIDDEN: "هذا الإجراء متاح لمالك الشركة فقط.",
}
function toError(message: string) {
  const key = Object.keys(messages).find((k) => message.includes(k))
  return key ? messages[key]! : "تعذر إتمام العملية الآن. حاول مرة أخرى."
}
const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "")

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Account> => {
    const { data, error } = await context.supabase.rpc("get_my_account")
    if (error) throw new Error("تعذر تحميل الحساب.")
    const email = typeof context.claims.email === "string" ? context.claims.email : ""
    const row = (data ?? {}) as Record<string, string>
    if (row["kind"] === "pharmacy") return { kind: "pharmacy", name: row["name"] ?? "", email }
    if (row["kind"] === "company" || row["kind"] === "driver") {
      return { kind: row["kind"], companyId: row["companyId"] ?? "", companyName: row["companyName"] ?? "", memberRole: (row["memberRole"] ?? "owner") as MemberRole, name: row["name"] ?? "", email }
    }
    return { kind: "none", email }
  })

export const accountQueryOptions = () => queryOptions({ queryKey: ["my-account"], queryFn: () => getMyAccount(), staleTime: 60_000 })

export const createCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { name: string }) => ({ name: text(input?.name, 100) }))
  .handler(async ({ data, context }): Promise<Result<null>> => {
    const { error } = await context.supabase.rpc("create_company", { p_name: data.name })
    return error ? { ok: false, error: toError(error.message) } : { ok: true, data: null }
  })

export const createCompanyInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { role: string }) => ({ role: text(input?.role, 20) }))
  .handler(async ({ data, context }): Promise<Result<string>> => {
    const { data: code, error } = await context.supabase.rpc("create_company_invite", { p_role: data.role })
    return error ? { ok: false, error: toError(error.message) } : { ok: true, data: String(code) }
  })

export const redeemCompanyInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string; fullName: string; phone: string }) => ({ code: text(input?.code, 20), fullName: text(input?.fullName, 120), phone: text(input?.phone, 30) }))
  .handler(async ({ data, context }): Promise<Result<null>> => {
    const { error } = await context.supabase.rpc("redeem_company_invite", { p_code: data.code, p_full_name: data.fullName, p_phone: data.phone })
    return error ? { ok: false, error: toError(error.message) } : { ok: true, data: null }
  })
