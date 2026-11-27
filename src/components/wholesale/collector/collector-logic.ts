export type CollectorInvoice = { id: string; amount: number; paid: number; dueDate: string }
export type CollectorAccount = { id: string; pharmacy: string; district: string; phone: string; invoices: CollectorInvoice[] }
export type PaymentMethod = "نقدًا" | "شيك" | "تحويل بنكي"
export type CollectionReceipt = { id: string; accountId: string; pharmacy: string; amount: number; method: PaymentMethod; reference: string; at: string }

export function invoiceDue(invoice: CollectorInvoice) { return Math.max(invoice.amount - invoice.paid, 0) }
export function accountDue(account: CollectorAccount) { return account.invoices.reduce((sum, inv) => sum + invoiceDue(inv), 0) }
export function overdueDays(dueDate: string, today: string) {
  return Math.max(Math.round((Date.parse(today) - Date.parse(dueDate)) / 86400000), 0)
}

/** Applies a payment to the oldest open invoices first. Rejects zero, negative or over-the-balance amounts. */
export function applyPayment(account: CollectorAccount, amount: number): CollectorAccount {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("المبلغ غير صالح")
  if (amount > accountDue(account)) throw new Error("المبلغ أكبر من المستحق")
  let left = amount
  const invoices = [...account.invoices].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((inv) => {
    const take = Math.min(invoiceDue(inv), left)
    left -= take
    return { ...inv, paid: inv.paid + take }
  })
  return { ...account, invoices }
}

export function daySummary(receipts: CollectionReceipt[]) {
  const by = (m: PaymentMethod) => receipts.filter((r) => r.method === m).reduce((s, r) => s + r.amount, 0)
  return { count: receipts.length, cash: by("نقدًا"), cheque: by("شيك"), transfer: by("تحويل بنكي"), total: receipts.reduce((s, r) => s + r.amount, 0) }
}
