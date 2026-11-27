import { describe, expect, it } from "vitest"
import { accountDue, applyPayment, daySummary, overdueDays, type CollectorAccount } from "@/components/wholesale/collector/collector-logic"

const acc: CollectorAccount = { id: "a", pharmacy: "p", district: "d", phone: "1", invoices: [
  { id: "new", amount: 500, paid: 0, dueDate: "2026-11-20" },
  { id: "old", amount: 300, paid: 100, dueDate: "2026-10-01" },
] }

describe("collector logic", () => {
  it("pays the oldest invoice first", () => {
    const r = applyPayment(acc, 250)
    expect(r.invoices.find((i) => i.id === "old")?.paid).toBe(300)
    expect(r.invoices.find((i) => i.id === "new")?.paid).toBe(50)
    expect(accountDue(r)).toBe(450)
  })
  it("rejects more than the balance or zero", () => {
    expect(() => applyPayment(acc, 701)).toThrow()
    expect(() => applyPayment(acc, 0)).toThrow()
  })
  it("counts overdue days and splits the day by method", () => {
    expect(overdueDays("2026-11-20", "2026-11-27")).toBe(7)
    expect(overdueDays("2026-12-01", "2026-11-27")).toBe(0)
    const s = daySummary([{ id: "1", accountId: "a", pharmacy: "p", amount: 100, method: "نقدًا", reference: "", at: "" }, { id: "2", accountId: "a", pharmacy: "p", amount: 50, method: "شيك", reference: "x", at: "" }])
    expect(s).toMatchObject({ count: 2, cash: 100, cheque: 50, transfer: 0, total: 150 })
  })
})
