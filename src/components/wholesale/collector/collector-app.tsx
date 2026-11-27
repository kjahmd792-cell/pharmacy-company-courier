import { useState } from "react"
import { Banknote, CheckCircle2, Landmark, MapPin, Phone, ReceiptText, Wallet } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, SectionHeading, StatusPill } from "@/components/wholesale/shared/shared"
import { accountDue, applyPayment, daySummary, invoiceDue, overdueDays, type CollectionReceipt, type CollectorAccount, type PaymentMethod } from "@/components/wholesale/collector/collector-logic"

const TODAY = "2026-11-27"
const seed: CollectorAccount[] = [
  { id: "c1", pharmacy: "صيدلية الشفاء", district: "حي النرجس", phone: "0551234567", invoices: [{ id: "INV-1042", amount: 4200, paid: 1200, dueDate: "2026-10-30" }, { id: "INV-1088", amount: 1850, paid: 0, dueDate: "2026-11-25" }] },
  { id: "c2", pharmacy: "صيدلية الدواء الأول", district: "حي الملقا", phone: "0559876543", invoices: [{ id: "INV-1051", amount: 2600, paid: 0, dueDate: "2026-11-10" }] },
  { id: "c3", pharmacy: "صيدلية النهدي - العليا", district: "حي العليا", phone: "0542223344", invoices: [{ id: "INV-1093", amount: 7300, paid: 2300, dueDate: "2026-12-05" }] },
  { id: "c4", pharmacy: "صيدلية الرعاية", district: "حي الياسمين", phone: "0567778899", invoices: [{ id: "INV-1012", amount: 980, paid: 0, dueDate: "2026-09-28" }] },
]
const methods: PaymentMethod[] = ["نقدًا", "شيك", "تحويل بنكي"]
type View = "visits" | "receipts" | "custody"

export function CollectorApp() {
  const [accounts, setAccounts] = useState(seed)
  const [receipts, setReceipts] = useState<CollectionReceipt[]>([])
  const [view, setView] = useState<View>("visits")
  const [openId, setOpenId] = useState<string | null>(null)
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState<PaymentMethod>("نقدًا")
  const [reference, setReference] = useState("")
  const [receipt, setReceipt] = useState<CollectionReceipt | null>(null)
  const [deposited, setDeposited] = useState(0)
  const summary = daySummary(receipts)
  const totalDue = accounts.reduce((s, a) => s + accountDue(a), 0)
  const custody = summary.cash - deposited

  function collect(event: React.FormEvent, account: CollectorAccount) {
    event.preventDefault()
    try {
      if (method !== "نقدًا" && !reference.trim()) throw new Error("أدخل رقم الشيك أو التحويل")
      const value = Number(amount)
      const updated = applyPayment(account, value)
      setAccounts((list) => list.map((a) => (a.id === account.id ? updated : a)))
      const r: CollectionReceipt = { id: `RC-${2401 + receipts.length}`, accountId: account.id, pharmacy: account.pharmacy, amount: value, method, reference: reference.trim(), at: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" }) }
      setReceipts((list) => [r, ...list])
      setReceipt(r); setOpenId(null)
      toast.success("تم تسجيل التحصيل")
    } catch (e) { toast.error(e instanceof Error ? e.message : "تعذر التسجيل") }
  }

  return (
    <div className="wholesale-shell collector-shell" dir="rtl">
      <div className="view-stack collector-stack">
        <div className="driver-hero"><div><span className="eyebrow light-eyebrow">جولة التحصيل · الرياض</span><h2>مرحبًا، سالم المحصّل</h2><p>زر الصيدليات، حصّل المستحقات، وسلّم العهدة للخزينة.</p></div><div className="driver-avatar" aria-hidden="true">س</div></div>
        <div className="driver-stat-grid">
          <div><span className="driver-stat-icon amber-icon"><Wallet aria-hidden="true" /></span><small>المستحق على جولتي</small><strong>{formatCurrency(totalDue)}</strong></div>
          <div><span className="driver-stat-icon green-icon"><CheckCircle2 aria-hidden="true" /></span><small>محصّل اليوم ({summary.count} سندات)</small><strong>{formatCurrency(summary.total)}</strong></div>
          <div><span className="driver-stat-icon"><Banknote aria-hidden="true" /></span><small>نقد في العهدة</small><strong>{formatCurrency(custody)}</strong></div>
        </div>
        <div className="filter-row" role="tablist" aria-label="أقسام المحصّل">
          {([["visits", "زيارات اليوم"], ["receipts", "سندات القبض"], ["custody", "العهدة والإيداع"]] as const).map(([id, label]) => <button key={id} role="tab" aria-selected={view === id} className={view === id ? "filter-chip active" : "filter-chip"} onClick={() => setView(id)}>{label}</button>)}
        </div>

        {view === "visits" && <>
          <SectionHeading eyebrow="قائمة الزيارات" title="الصيدليات المستحقة" description="مرتبة حسب أقدم فاتورة متأخرة." />
          <div className="delivery-list">{[...accounts].sort((a, b) => (a.invoices[0]?.dueDate ?? "").localeCompare(b.invoices[0]?.dueDate ?? "")).map((account) => {
            const due = accountDue(account)
            const oldest = account.invoices.filter((i) => invoiceDue(i) > 0).map((i) => overdueDays(i.dueDate, TODAY)).reduce((m, d) => Math.max(m, d), 0)
            return <article className="delivery-card" key={account.id}>
              <div className="delivery-card-top"><div><strong>{account.pharmacy}</strong><small className="collector-sub"><MapPin aria-hidden="true" /> {account.district}</small></div>
                <StatusPill tone={due === 0 ? "green" : oldest > 30 ? "red" : oldest > 0 ? "amber" : "teal"}>{due === 0 ? "مسدد" : oldest > 0 ? `متأخر ${oldest} يوم` : "غير مستحق بعد"}</StatusPill></div>
              <ul className="collector-invoices">{account.invoices.map((inv) => <li key={inv.id}><span>{inv.id} · استحقاق {inv.dueDate}</span><strong>{formatCurrency(invoiceDue(inv))}</strong></li>)}</ul>
              <div className="collector-actions"><strong className="collector-total">المتبقي: {formatCurrency(due)}</strong>
                <a className="subtle-button collector-big" href={`tel:${account.phone}`}><Phone aria-hidden="true" /> اتصال</a>
                {due > 0 && <button type="button" className="primary-button collector-big" onClick={() => { setOpenId(account.id); setAmount(String(due)); setMethod("نقدًا"); setReference("") }}><ReceiptText aria-hidden="true" /> تحصيل</button>}</div>
              {openId === account.id && <form className="collector-form" onSubmit={(e) => collect(e, account)}>
                <label>المبلغ المحصّل<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
                <div className="collector-methods">{methods.map((m) => <button type="button" key={m} className={method === m ? "filter-chip active" : "filter-chip"} onClick={() => setMethod(m)}>{m}</button>)}</div>
                {method !== "نقدًا" && <label>{method === "شيك" ? "رقم الشيك" : "رقم الحوالة"}<input value={reference} onChange={(e) => setReference(e.target.value)} /></label>}
                <div className="collector-actions"><button type="submit" className="primary-button collector-big">تأكيد وإصدار سند</button><button type="button" className="subtle-button collector-big" onClick={() => setOpenId(null)}>إلغاء</button></div>
              </form>}
            </article>
          })}</div>
        </>}

        {view === "receipts" && <>
          <SectionHeading eyebrow="سندات اليوم" title="سندات القبض" description={`نقدًا ${formatCurrency(summary.cash)} · شيكات ${formatCurrency(summary.cheque)} · تحويلات ${formatCurrency(summary.transfer)}`} />
          {receipts.length === 0 ? <p className="collector-empty">لا توجد سندات بعد. سجّل أول تحصيل من «زيارات اليوم».</p> :
            <div className="delivery-list">{receipts.map((r) => <article className="delivery-card" key={r.id}><div className="delivery-card-top"><div><strong>{r.id} · {r.pharmacy}</strong><small>{r.at} · {r.method}{r.reference ? ` · ${r.reference}` : ""}</small></div><strong>{formatCurrency(r.amount)}</strong></div><button type="button" className="subtle-button" onClick={() => setReceipt(r)}>عرض السند</button></article>)}</div>}
        </>}

        {view === "custody" && <>
          <SectionHeading eyebrow="نهاية الجولة" title="العهدة والإيداع" description="يودَع النقد في خزينة الشركة، والشيكات تسلَّم للمحاسب." />
          <div className="delivery-card collector-custody">
            <div><small>إجمالي النقد المحصّل</small><strong>{formatCurrency(summary.cash)}</strong></div>
            <div><small>تم إيداعه</small><strong>{formatCurrency(deposited)}</strong></div>
            <div><small>متبقٍ في العهدة</small><strong>{formatCurrency(custody)}</strong></div>
            <div><small>شيكات للتسليم</small><strong>{formatCurrency(summary.cheque)}</strong></div>
            <button type="button" className="primary-button collector-big" disabled={custody <= 0} onClick={() => { setDeposited(summary.cash); toast.success("تم إيداع العهدة في الخزينة") }}><Landmark aria-hidden="true" /> إيداع العهدة في الخزينة</button>
          </div>
        </>}
      </div>

      {receipt && <div className="modal-backdrop" role="dialog" aria-label="سند قبض" onClick={() => setReceipt(null)}><div className="modal-card collector-receipt" onClick={(e) => e.stopPropagation()}>
        <h3>سند قبض {receipt.id}</h3><p>شركة الشاعر لتوزيع الأدوية</p>
        <dl><dt>استلمنا من</dt><dd>{receipt.pharmacy}</dd><dt>المبلغ</dt><dd>{formatCurrency(receipt.amount)}</dd><dt>طريقة الدفع</dt><dd>{receipt.method}{receipt.reference ? ` · ${receipt.reference}` : ""}</dd><dt>الوقت</dt><dd>{receipt.at}</dd><dt>المحصّل</dt><dd>سالم المحصّل</dd></dl>
        <button type="button" className="primary-button collector-big" onClick={() => setReceipt(null)}>إغلاق</button>
      </div></div>}
    </div>
  )
}
