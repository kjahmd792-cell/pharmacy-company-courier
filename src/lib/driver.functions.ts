import { createServerFn } from "@tanstack/react-start"
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware"

const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "")

export type DriverOrder = {
  id: string
  pharmacy: string
  phone: string
  address: string
  recipient: string
  window: string
  totalCents: number
  paidCents: number
  paymentMethod: string
  delivered: boolean
}
export type DriverPortalData =
  | { profile: null }
  | { profile: { fullName: string; phone: string; vehicle: string }; orders: DriverOrder[] }
export type DriverResult = { ok: true } | { ok: false; error: string }

const errors: Record<string, string> = {
  account_is_pharmacy: "هذا الحساب مسجّل كصيدلية ولا يمكن استخدامه كمندوب.",
  invalid_input: "أدخل الاسم ورقم جوال صحيحًا.",
  order_not_found: "الطلب غير مسند إليك.",
  already_delivered: "تم تسليم هذا الطلب مسبقًا.",
  invalid_amount: "المبلغ المحصّل غير صحيح.",
  forbidden: "هذا الحساب ليس حساب مندوب.",
}
const message = (raw: string | undefined, fallback: string) => {
  const key = Object.keys(errors).find((k) => raw?.includes(k))
  return key ? errors[key] ?? fallback : fallback
}

export const getDriverPortal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DriverPortalData> => {
    const { supabase, userId } = context
    const { data: profile, error } = await supabase.from("driver_profiles").select("*").eq("user_id", userId).maybeSingle()
    if (error) throw new Error("تعذر تحميل ملف المندوب.")
    if (!profile) return { profile: null }
    const { data: rows, error: ordersError } = await supabase
      .from("pharmacy_orders")
      .select("id, pharmacy, pharmacy_phone, delivery_address, recipient_name, requested_delivery_window, total_cents, paid_cents, payment_method, delivery_status")
      .eq("assigned_to", userId)
      .order("created_at", { ascending: false })
    if (ordersError) throw new Error("تعذر تحميل الطلبات.")
    return {
      profile: { fullName: profile.full_name, phone: profile.phone, vehicle: profile.vehicle },
      orders: (rows ?? []).map((r) => ({
        id: r.id,
        pharmacy: r.pharmacy,
        phone: r.pharmacy_phone,
        address: r.delivery_address,
        recipient: r.recipient_name,
        window: r.requested_delivery_window,
        totalCents: r.total_cents,
        paidCents: r.paid_cents,
        paymentMethod: r.payment_method,
        delivered: r.delivery_status === "delivered",
      })),
    }
  })

export const getMyRoles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<string[]> => {
    const { data } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId)
    return (data ?? []).map((r) => r.role)
  })

export const completeDriverRegistration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { fullName: string; phone: string; vehicle: string }) => ({
    fullName: text(input?.fullName, 120),
    phone: text(input?.phone, 30),
    vehicle: text(input?.vehicle, 80),
  }))
  .handler(async ({ data, context }): Promise<DriverResult> => {
    const { error } = await context.supabase.rpc("complete_driver_registration", {
      p_full_name: data.fullName,
      p_phone: data.phone,
      p_vehicle: data.vehicle,
    })
    if (error) return { ok: false, error: message(error.message, "تعذر حفظ الملف الآن.") }
    return { ok: true }
  })

export const driverCompleteDelivery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { orderId: string; paidCents: number; method: string }) => ({
    orderId: text(input?.orderId, 64),
    paidCents: Number.isFinite(input?.paidCents) ? Math.round(input.paidCents) : -1,
    method: text(input?.method, 40),
  }))
  .handler(async ({ data, context }): Promise<DriverResult> => {
    const { error } = await context.supabase.rpc("driver_complete_delivery", {
      p_order_id: data.orderId,
      p_paid_cents: data.paidCents,
      p_method: data.method,
    })
    if (error) return { ok: false, error: message(error.message, "تعذر تأكيد التسليم الآن.") }
    return { ok: true }
  })
