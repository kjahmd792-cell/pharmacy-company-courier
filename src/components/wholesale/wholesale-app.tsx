
import { Fragment, useMemo, useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { LogOut } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import type { Account } from "@/lib/account.functions"
import { CompanyInvitesPanel } from "@/components/wholesale/company/company-invites-panel"
import {
  Activity,
  Archive,
  BarChart3,
  Boxes,
  Bot,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Factory,
  Heart,
  History,
  LifeBuoy,
  ListChecks,
  MoreHorizontal,
  Plug,
  ReceiptText,
  RotateCcw,
  Route as RouteIcon,
  FileText,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ClipboardCheck,
  Radio,
  ShoppingCart,
  Bike,
  MapPinned,
  Wallet,
  Landmark,
  Receipt,
  Store,
  Tag,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react"
import { BranchesView, OffersView, SettingsView } from "@/components/wholesale/company/feature-views"
import { CompanyDashboard, InvoicesView, InventoryView, OrdersView, PharmaciesView } from "@/components/wholesale/company/company-views"
import { CompanyDispatchView } from "@/components/wholesale/company/dispatch-view"
import { CompanyTeamView } from "@/components/wholesale/company/company-team-view"
import { DeliveryView } from "@/components/wholesale/driver/delivery-view"
import { PharmacyAccount, PharmacyCart, PharmacyCatalog, PharmacyHome, PharmacyInvoices, PharmacyOrders } from "@/components/wholesale/pharmacy/pharmacy-views"
import { PharmacyFavorites, PharmacyStatement, PharmacySupport, PharmacyTracking, type ReorderList } from "@/components/wholesale/pharmacy/pharmacy-extras"
import { ReportsView } from "@/components/wholesale/company/reports-view"
import { PharmacyOtpAlerts, PharmacyOtpBell } from "@/components/wholesale/pharmacy/pharmacy-otp-notifications"
import { ArchiveView } from "@/components/wholesale/company/archive-view"
import { demoArchiveOrders, demoDeliveryAgents, demoInvoices, demoOrders, demoPharmacies, demoProducts } from "@/components/wholesale/shared/demo-data"
import { formatCurrency } from "@/components/wholesale/shared/shared"
import { toast } from "sonner"
import { ActivityView } from "@/components/wholesale/company/activity-view"
import { AssistantView } from "@/components/wholesale/company/assistant-view"
import { CreditView } from "@/components/wholesale/company/credit-view"
import { ExpiryView, type BatchAction } from "@/components/wholesale/company/expiry-view"
import { IntegrationsView } from "@/components/wholesale/company/integrations-view"
import { NotificationCenter, buildNotifications, type AppNotification } from "@/components/wholesale/company/notifications-center"
import { ReturnsView, type NewReturn } from "@/components/wholesale/company/returns-view"
import { SuppliersView, expectedDate, type NewPurchaseOrder } from "@/components/wholesale/company/suppliers-view"
import { DEMO_NOW, createDemoBatches, demoActivity, demoActorNames, demoCreditProfiles, demoIntegrations, demoPurchaseOrders, demoReturns, demoSuppliers, restockableReasons, type ActivityEntry, type Batch, type CreditProfile, type Integration, type PurchaseOrder, type ReturnRequest, type Supplier } from "@/components/wholesale/company/ops-data"
import { applyCreditNote, returnAmount } from "@/components/wholesale/company/ops-logic"
import { cartPricing, catalogOffers } from "@/components/wholesale/pharmacy/portal-logic"
import { Modal } from "@/components/wholesale/shared/modal"
import { CustodyView, ExpensesView, FleetView, LiveMapView, LiveOrdersView, PosView, SecurityView, StockTakeView, TreasuryView, demoExpenses, demoVouchers } from "@/components/wholesale/company/phase6-views"
import { adjustedStock, type Expense, type StockCount, type Voucher } from "@/components/wholesale/company/phase6-logic"
import type { CartLine, CheckoutDetails, DeliveryEvidence, DeliveryStatus, Invoice, Order, Pharmacy, Product } from "@/components/wholesale/shared/types"

export type DemoRole = "owner" | "inventory" | "orders" | "dispatcher" | "driver" | "pharmacy"
type Tab = "overview" | "archive" | "orders" | "inventory" | "pharmacies" | "deliveries" | "invoices" | "reports" | "team" | "branches" | "offers" | "settings" | "expiry" | "returns" | "suppliers" | "credit" | "integrations" | "activity" | "assistant" | "security" | "stocktake" | "live" | "pos" | "fleet" | "livemap" | "custody" | "treasury" | "expenses" | "home" | "catalog" | "cart" | "favorites" | "tracking" | "support" | "statement" | "account"
type InitialRole = "company" | "driver" | "pharmacy"
type Props = { initialRole: InitialRole; initialDemoRole?: DemoRole; startTour?: boolean | undefined; account?: Account }

type NavItem = { id: Tab; label: string; icon: LucideIcon; badge?: string; group?: string }

const companyNavigation: NavItem[] = [
  { id: "overview", label: "نظرة عامة", icon: LayoutDashboard, group: "التشغيل" },
  { id: "orders", label: "الطلبات", icon: ClipboardList, group: "التشغيل" },
  { id: "inventory", label: "المخزون", icon: Boxes, group: "التشغيل" },
  { id: "expiry", label: "الصلاحية والتشغيلات", icon: CalendarClock, badge: "جديد", group: "التشغيل" },
  { id: "suppliers", label: "الموردون والمشتريات", icon: Factory, badge: "جديد", group: "التشغيل" },
  { id: "stocktake", label: "جرد المخزون", icon: ClipboardCheck, badge: "جديد", group: "المخزون" },
  { id: "live", label: "الطلبات الحية", icon: Radio, badge: "جديد", group: "المبيعات" },
  { id: "pos", label: "البيع المباشر", icon: ShoppingCart, badge: "جديد", group: "المبيعات" },
  { id: "deliveries", label: "التوصيل", icon: Truck, group: "التشغيل" },
  { id: "fleet", label: "أسطول المناديب", icon: Bike, badge: "جديد", group: "التوصيل" },
  { id: "livemap", label: "التتبع اللحظي", icon: MapPinned, badge: "جديد", group: "التوصيل" },
  { id: "custody", label: "تسوية العهد", icon: Wallet, badge: "جديد", group: "التوصيل" },
  { id: "returns", label: "المرتجعات", icon: RotateCcw, badge: "جديد", group: "التشغيل" },
  { id: "pharmacies", label: "الصيدليات", icon: Store, group: "العملاء والمالية" },
  { id: "invoices", label: "الفواتير والتحصيل", icon: FileText, group: "العملاء والمالية" },
  { id: "credit", label: "الحدود الائتمانية", icon: CreditCard, badge: "جديد", group: "العملاء والمالية" },
  { id: "offers", label: "العروض التجارية", icon: Tag, group: "العملاء والمالية" },
  { id: "treasury", label: "الخزينة", icon: Landmark, badge: "جديد", group: "المالية" },
  { id: "expenses", label: "المصروفات التشغيلية", icon: Receipt, badge: "جديد", group: "المالية" },
  { id: "reports", label: "التقارير", icon: BarChart3, group: "التحليل" },
  { id: "assistant", label: "المساعد الذكي", icon: Bot, badge: "جديد", group: "التحليل" },
  { id: "archive", label: "الأرشيف", icon: Archive, group: "التحليل" },
  { id: "activity", label: "سجل النشاط", icon: History, group: "التحليل" },
  { id: "security", label: "الأمان والتحقق الثنائي", icon: ShieldCheck, badge: "جديد", group: "الأمان" },
  { id: "team", label: "الفريق والصلاحيات", icon: Users, group: "الإدارة" },
  { id: "branches", label: "الفروع والتغطية", icon: Building2, group: "الإدارة" },
  { id: "integrations", label: "التكاملات", icon: Plug, badge: "جديد", group: "الإدارة" },
  { id: "settings", label: "إعدادات الشركة", icon: Settings, group: "الإدارة" },
]

const pharmacyNavigation: NavItem[] = [
  { id: "home", label: "الرئيسية", icon: LayoutDashboard },
  { id: "catalog", label: "كتالوج المنتجات", icon: Package },
  { id: "favorites", label: "المفضلة والقوائم", icon: Heart, badge: "جديد" },
  { id: "cart", label: "سلة الطلبات", icon: ClipboardList },
  { id: "orders", label: "طلباتي", icon: Truck },
  { id: "tracking", label: "التتبع والمرتجعات", icon: RouteIcon, badge: "جديد" },
  { id: "invoices", label: "الفواتير", icon: FileText },
  { id: "statement", label: "كشف الحساب", icon: ReceiptText, badge: "جديد" },
  { id: "support", label: "الدعم والتذاكر", icon: LifeBuoy, badge: "جديد" },
  { id: "account", label: "حساب الصيدلية", icon: Store },
]

const pharmacyMobilePrimary: Tab[] = ["home", "catalog", "cart", "tracking"]

const roleNavigation: Record<DemoRole, Tab[]> = {
  owner: companyNavigation.map((item) => item.id),
  inventory: ["overview", "inventory", "expiry", "suppliers", "returns", "stocktake", "assistant", "branches"],
  orders: ["overview", "orders", "returns", "pharmacies", "invoices", "credit", "reports", "live", "pos", "assistant", "archive"],
  dispatcher: ["overview", "orders", "deliveries", "fleet", "livemap", "custody", "branches"],
  driver: ["deliveries"],
  pharmacy: ["home", "catalog", "cart", "favorites", "orders", "tracking", "invoices", "statement", "support", "account"],
}

const roleLabels: Record<DemoRole, string> = {
  owner: "مالك الشركة",
  inventory: "مسؤول المخزون",
  orders: "مسؤول الطلبات",
  dispatcher: "مسؤول التوصيل",
  driver: "مندوب التوصيل",
  pharmacy: "حساب الصيدلية",
}

const pageCopy: Record<Tab, { title: string; subtitle: string }> = {
  overview: { title: "لوحة المعلومات", subtitle: "ملخص عمليات شركة الشاعر للتوزيع الدوائي" },
  orders: { title: "الطلبات", subtitle: "مراجعة الطلبات ومتابعة حالتها خطوة بخطوة" },
  inventory: { title: "المخزون", subtitle: "المنتجات والكميات والتنبيهات في مكان واحد" },
  pharmacies: { title: "الصيدليات", subtitle: "متابعة العملاء وحالة الطلبات لكل صيدلية" },
  deliveries: { title: "الإسناد والتوصيل", subtitle: "توزيع الطلبات ومتابعة مسارات التسليم" },
  invoices: { title: "الفواتير والتحصيل", subtitle: "متابعة الفواتير والمبالغ المستحقة" },
  reports: { title: "التقارير والتحليلات", subtitle: "قراءة سريعة لحركة المبيعات والتشغيل" },
  archive: { title: "الأرشيف", subtitle: "أرشيف متكامل لفواتير البضائع وسندات التسليم لكل صيدلية" },
  team: { title: "الفريق والصلاحيات", subtitle: "أعضاء الفريق وصلاحيات كل دور" },
  branches: { title: "الفروع والتغطية", subtitle: "مواقع التوزيع والمندوبون ومناطق التغطية" },
  offers: { title: "العروض التجارية", subtitle: "حملات الخصم وأداؤها لدى الصيدليات" },
  settings: { title: "إعدادات الشركة", subtitle: "تفضيلات مساحة العمل وبياناتها" },
  expiry: { title: "الصلاحية والتشغيلات", subtitle: "تنبيهات قبل 90 و60 و30 يومًا لكل تشغيلة" },
  returns: { title: "المرتجعات", subtitle: "طلبات الإرجاع وأثرها على المخزون والفواتير" },
  suppliers: { title: "الموردون وأوامر الشراء", subtitle: "إعادة الطلب واستلام البضاعة من الموردين" },
  credit: { title: "الحدود الائتمانية والتحصيل", subtitle: "أعمار الديون وتذكيرات السداد لكل صيدلية" },
  integrations: { title: "التكاملات", subtitle: "الربط مع الخدمات الحكومية والتواصل والمحاسبة" },
  activity: { title: "سجل النشاط", subtitle: "من غيّر ماذا ومتى داخل مساحة الشركة" },
  security: { title: "الأمان", subtitle: "التحقق الثنائي والجلسات النشطة" },
  stocktake: { title: "جرد المخزون", subtitle: "الكمية الفعلية والفروقات والتالف" },
  live: { title: "الطلبات الحية", subtitle: "طلبات تصل لحظيًا مع تنبيه صوتي" },
  pos: { title: "البيع المباشر", subtitle: "فاتورة يدوية تخصم من المخزون" },
  fleet: { title: "أسطول المناديب", subtitle: "بيانات وحالة كل مندوب" },
  livemap: { title: "التتبع اللحظي", subtitle: "مواقع المناديب والطلبات" },
  custody: { title: "تسوية العهد", subtitle: "النقد المحصّل مع المناديب وإيداعه" },
  treasury: { title: "الخزينة", subtitle: "سندات القبض والصرف والرصيد" },
  expenses: { title: "المصروفات التشغيلية", subtitle: "المصروفات وصافي الربح" },
  assistant: { title: "المساعد الذكي", subtitle: "اقتراحات مبنية على بيانات الطلبات والمخزون" },
  home: { title: "الرئيسية", subtitle: "ملخص حساب الصيدلية" },
  catalog: { title: "كتالوج المنتجات", subtitle: "تصفح المنتجات وأضف احتياجاتك إلى السلة" },
  cart: { title: "سلة الطلبات", subtitle: "راجع الأصناف وتفاصيل التسليم قبل الإرسال" },
  favorites: { title: "المفضلة والطلب المتكرر", subtitle: "قوائم جاهزة تختصر وقت تجهيز طلبك" },
  tracking: { title: "التتبع والمرتجعات", subtitle: "خط الطلب الزمني ورمز التسليم وطلبات الإرجاع" },
  support: { title: "الدعم والتذاكر", subtitle: "افتح تذكرة وتابع رد فريق الدعم" },
  statement: { title: "كشف الحساب", subtitle: "الفواتير والمدفوعات والرصيد المستحق" },
  account: { title: "حساب الصيدلية", subtitle: "بيانات الحساب والرصيد التجريبي" },
}

const startTab = (role: DemoRole): Tab => role === "driver" ? "deliveries" : role === "pharmacy" ? "home" : role === "inventory" ? "inventory" : role === "orders" ? "orders" : role === "dispatcher" ? "deliveries" : "overview"

export function WholesaleApp({ initialRole, initialDemoRole, account }: Props) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const accountTitle = !account ? "شركة الشاعر · عرض تجريبي" : account.kind === "company" || account.kind === "driver" ? account.companyName : account.kind === "pharmacy" ? account.name : ""
  async function signOut() {
    await queryClient.cancelQueries()
    queryClient.clear()
    await supabase.auth.signOut()
    navigate({ to: "/sign-in", replace: true })
  }
  const [activeRole, setActiveRole] = useState<DemoRole>(() => initialDemoRole ?? (initialRole === "company" ? "owner" : initialRole))
  const [tab, setTab] = useState<Tab>(() => startTab(initialDemoRole ?? (initialRole === "company" ? "owner" : initialRole)))
  const [orders, setOrders] = useState<Order[]>(() => demoOrders.map((order) => ({ ...order, items: order.items.map((item) => ({ ...item })), deliveryProof: order.deliveryProof ? { ...order.deliveryProof } : undefined })))
  const [products, setProducts] = useState<Product[]>(() => demoProducts.map((product) => ({ ...product })))
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>(() => demoPharmacies.map((pharmacy) => ({ ...pharmacy })))
  const [invoices, setInvoices] = useState<Invoice[]>(() => demoInvoices.map((invoice) => ({ ...invoice })))
  const [cart, setCart] = useState<CartLine[]>([])
  const [driverName, setDriverName] = useState(demoDeliveryAgents[0]!.name)
  const [catalogQuery, setCatalogQuery] = useState("")
  const [feedback, setFeedback] = useState("")
  const [batches, setBatches] = useState<Batch[]>(() => createDemoBatches())
  const [returns, setReturns] = useState<ReturnRequest[]>(() => demoReturns.map((item) => ({ ...item })))
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => demoSuppliers.map((item) => ({ ...item })))
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => demoPurchaseOrders.map((po) => ({ ...po, lines: po.lines.map((line) => ({ ...line })) })))
  const [creditProfiles, setCreditProfiles] = useState<CreditProfile[]>(() => demoCreditProfiles.map((item) => ({ ...item })))
  const [integrations, setIntegrations] = useState<Integration[]>(() => demoIntegrations.map((item) => ({ ...item })))
  const [activity, setActivity] = useState<ActivityEntry[]>(() => demoActivity.map((item) => ({ ...item })))
  const [readNotifications, setReadNotifications] = useState<string[]>([])
  const [favorites, setFavorites] = useState<string[]>(["MED-1042", "MED-1050"])
  const [reorderLists, setReorderLists] = useState<ReorderList[]>([{ id: "LIST-1", name: "طلب الأسبوع", lines: [{ productId: "MED-1042", quantity: 6 }, { productId: "MED-1086", quantity: 2 }] }])
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const [vouchers, setVouchers] = useState<Voucher[]>(demoVouchers)
  const [expenses, setExpenses] = useState<Expense[]>(demoExpenses)

  const isCompany = !["driver", "pharmacy"].includes(activeRole)
  const isPharmacy = activeRole === "pharmacy"
  const isDriver = activeRole === "driver"
  const currentPharmacy = demoPharmacies[0]!
  const pharmacyOrders = orders.filter((order) => order.pharmacy === currentPharmacy.name)
  const pharmacyInvoices = invoices.filter((invoice) => invoice.pharmacy === currentPharmacy.name)
  const navItems = isPharmacy
    ? pharmacyNavigation
    : companyNavigation.filter((item) => roleNavigation[activeRole].includes(item.id))
  const page = pageCopy[tab]
  const currentDriverId = demoDeliveryAgents.find((agent) => agent.name === driverName)?.id
  const cartCount = cart.reduce((total, line) => total + line.quantity, 0)
  const outstandingBalance = pharmacyInvoices.reduce((total, invoice) => total + Math.max(invoice.total - invoice.paidAmount, 0), 0)
  const allOrders = useMemo(() => [...orders, ...demoArchiveOrders], [orders])
  const notifications = useMemo(() => isCompany
    ? buildNotifications({ products, orders, allOrders, batches, returns }).filter((item) => roleNavigation[activeRole].includes(item.tab))
    : [], [isCompany, products, orders, allOrders, batches, returns, activeRole])
  const actorName = activeRole === "driver" ? driverName : demoActorNames[activeRole]

  function log(section: string, action: string) {
    setActivity((current) => [{ id: `ACT-${Date.now()}-${current.length}`, at: new Date().toISOString(), actor: actorName, role: roleLabels[activeRole], section, action }, ...current])
  }

  function act(section: string, action: string, message = action) {
    log(section, action)
    toast.success(message)
  }

  function notify(message: string) {
    setFeedback(message)
  }

  function switchRole(role: DemoRole) {
    if (account) return
    setActiveRole(role)
    setTab(startTab(role))
    setFeedback("")
    setMobileMoreOpen(false)
  }

  function openTab(nextTab: Tab) {
    setTab(nextTab)
    setFeedback("")
    setMobileMoreOpen(false)
  }

  function addToCart(productId: string) {
    const product = products.find((item) => item.id === productId)
    const currentQuantity = cart.find((item) => item.productId === productId)?.quantity ?? 0
    if (!product || currentQuantity >= product.stock - product.reserved) return
    setCart((current) => {
      const existing = current.find((item) => item.productId === productId)
      return existing
        ? current.map((item) => item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { productId, quantity: 1 }]
    })
    notify("أُضيف المنتج إلى السلة التجريبية.")
  }

  function removeFromCart(productId: string) {
    setCart((current) => current.flatMap((item) => item.productId !== productId ? [item] : item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : []))
  }

  function toggleFavorite(productId: string) {
    const removing = favorites.includes(productId)
    setFavorites((current) => removing ? current.filter((id) => id !== productId) : [...current, productId])
    const product = products.find((item) => item.id === productId)
    toast.success(removing ? `أُزيل ${product?.name ?? "الصنف"} من المفضلة` : `حُفظ ${product?.name ?? "الصنف"} في المفضلة`)
  }

  function saveReorderList(name: string) {
    const id = `LIST-${Date.now()}`
    setReorderLists((current) => [{ id, name, lines: cart.map((line) => ({ ...line })) }, ...current])
    log("الصيدلية", `حفظ قائمة الطلب المتكرر ${name}`)
    toast.success(`تم حفظ «${name}» للطلب المتكرر`)
  }

  function useReorderList(list: ReorderList) {
    const next = cart.map((line) => ({ ...line }))
    for (const line of list.lines) {
      const product = products.find((item) => item.id === line.productId)
      if (!product) continue
      const available = Math.max(product.stock - product.reserved, 0)
      const existing = next.find((item) => item.productId === line.productId)
      if (existing) existing.quantity = Math.min(available, existing.quantity + line.quantity)
      else if (available > 0) next.push({ productId: line.productId, quantity: Math.min(available, line.quantity) })
    }
    setCart(next)
    setTab("cart")
    notify(next.length ? `أُضيفت الأصناف المتاحة من «${list.name}» إلى السلة.` : "لا توجد كميات متاحة من هذه القائمة حاليًا.")
  }

  function deleteReorderList(id: string) {
    setReorderLists((current) => current.filter((list) => list.id !== id))
    toast.success("تم حذف القائمة")
  }

  function submitOrder(details: CheckoutDetails) {
    const pricing = cartPricing(cart, products, catalogOffers)
    const lineItems = cart.flatMap((line) => {
      const product = products.find((item) => item.id === line.productId)
      return product ? [{ productId: product.id, name: product.name, quantity: line.quantity, unitPrice: pricing.prices[product.id] ?? product.price }] : []
    })
    if (!lineItems.length) return notify("أضف منتجًا واحدًا على الأقل قبل إرسال الطلب.")
    const nextNumber = Math.max(240, ...orders.map((order) => Number(order.id.replace("ORD-", "")) || 0)) + 1
    const order: Order = {
      id: `ORD-${nextNumber}`,
      pharmacy: currentPharmacy.name,
      pharmacyPhone: details.phone,
      recipientName: details.recipientName,
      deliveryAddress: details.address,
      requestedDeliveryWindow: details.deliveryWindow,
      region: currentPharmacy.region,
      items: lineItems,
      total: pricing.total,
      orderStatus: "pending",
      deliveryStatus: null,
      paymentStatus: "unpaid",
      paymentMethod: details.paymentMethod,
      paidAmount: 0,
      assignedTo: null,
      createdAt: new Date().toISOString(),
      invoiceId: null,
      note: details.note,
    }
    setOrders((current) => [order, ...current])
    setProducts((current) => current.map((product) => {
      const ordered = lineItems.find((item) => item.productId === product.id)?.quantity ?? 0
      return ordered ? { ...product, reserved: product.reserved + ordered } : product
    }))
    setCart([])
    setTab("orders")
    notify(`تم إنشاء الطلب التجريبي ${order.id}. لن يُحفظ بعد مغادرة العرض.`)
    log("الطلبات", `إنشاء طلب ${order.id} بقيمة ${formatCurrency(order.total)}`)
  }

  function reorderOrder(orderId: string) {
    const order = orders.find((item) => item.id === orderId)
    if (!order) return
    setCart(order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })))
    setTab("cart")
    notify("تمت إعادة الأصناف إلى السلة التجريبية.")
  }

  function cancelPharmacyOrder(orderId: string) {
    const order = orders.find((item) => item.id === orderId)
    if (!order || order.orderStatus !== "pending") return
    setOrders((current) => current.map((item) => item.id === orderId ? { ...item, orderStatus: "cancelled" } : item))
    setProducts((current) => current.map((product) => {
      const reserved = order.items.find((item) => item.productId === product.id)?.quantity ?? 0
      return reserved ? { ...product, reserved: Math.max(0, product.reserved - reserved) } : product
    }))
    notify(`تم إلغاء ${orderId} في العرض التجريبي.`)
    log("الطلبات", `إلغاء الطلب ${orderId} من الصيدلية`)
  }

  function updateOrder(order: Order) {
    setOrders((current) => current.map((item) => item.id === order.id ? order : item))
    if (!order.invoiceId) return
    const nextInvoice: Invoice = { id: order.invoiceId, orderId: order.id, pharmacy: order.pharmacy, issuedAt: order.createdAt, total: order.total, paidAmount: order.paidAmount, paymentMethod: order.paymentMethod }
    setInvoices((current) => current.some((item) => item.orderId === order.id)
      ? current.map((item) => item.orderId === order.id ? nextInvoice : item)
      : [nextInvoice, ...current])
  }

  function advanceOrder(orderId: string) {
    const order = orders.find((item) => item.id === orderId)
    if (!order) return
    const nextStatus = order.orderStatus === "pending" ? "accepted" : order.orderStatus === "accepted" ? "preparing" : order.orderStatus === "preparing" ? "ready" : null
    if (!nextStatus) return
    setOrders((current) => current.map((item) => item.id === orderId ? { ...item, orderStatus: nextStatus } : item))
    notify(`تم تحديث الطلب ${orderId} داخل العرض التجريبي.`)
    log("الطلبات", `نقل الطلب ${orderId} إلى مرحلة "${nextStatus === "accepted" ? "مقبول" : nextStatus === "preparing" ? "قيد التجهيز" : "جاهز للتوصيل"}"`)
  }

  function rejectOrder(orderId: string) {
    const order = orders.find((item) => item.id === orderId)
    if (!order) return
    setOrders((current) => current.map((item) => item.id === orderId ? { ...item, orderStatus: "rejected", rejectionReason: "رفض تجريبي من لوحة الشركة" } : item))
    setProducts((current) => current.map((product) => {
      const reserved = order.items.find((item) => item.productId === product.id)?.quantity ?? 0
      return reserved ? { ...product, reserved: Math.max(0, product.reserved - reserved) } : product
    }))
    notify(`تم رفض ${orderId} داخل العرض التجريبي.`)
    log("الطلبات", `رفض الطلب ${orderId}`)
  }

  function assignDelivery(orderId: string, agentId: string) {
    const order = orders.find((item) => item.id === orderId)
    const agent = demoDeliveryAgents.find((item) => item.id === agentId)
    if (!order || !agent) return
    const invoiceId = order.invoiceId ?? `INV-${order.id.replace("ORD-", "")}`
    updateOrder({ ...order, orderStatus: "out_for_delivery", deliveryStatus: "assigned", assignedTo: agent.id, invoiceId })
    notify(`تم إسناد ${orderId} إلى ${agent.name} في العرض التجريبي.`)
    log("التوصيل", `إسناد الطلب ${orderId} إلى ${agent.name}`)
  }

  function restock(productId: string, quantity: number) {
    setProducts((current) => current.map((product) => product.id === productId ? { ...product, stock: product.stock + quantity } : product))
    notify(`تمت إضافة ${quantity.toLocaleString("ar-SA")} وحدة إلى المخزون التجريبي؛ لن تُحفظ التغييرات.`)
    log("المخزون", `إضافة ${quantity.toLocaleString("ar-SA")} وحدة إلى ${products.find((product) => product.id === productId)?.name ?? productId}`)
  }

  function saveProduct(product: Product) {
    setProducts((current) => current.some((item) => item.id === product.id)
      ? current.map((item) => item.id === product.id ? product : item)
      : [product, ...current])
    notify(`تم تحديث ${product.name} في بيانات العرض التجريبي.`)
    log("المخزون", `حفظ بيانات الصنف ${product.name}`)
  }

  function togglePharmacy(pharmacyId: string) {
    const target = pharmacies.find((pharmacy) => pharmacy.id === pharmacyId)
    if (target) log("الصيدليات", `${target.status === "approved" ? "إيقاف" : target.status === "pending" ? "اعتماد" : "إعادة تفعيل"} ${target.name}`)
    setPharmacies((current) => current.map((pharmacy) => pharmacy.id === pharmacyId
      ? { ...pharmacy, status: pharmacy.status === "approved" ? "suspended" : "approved" }
      : pharmacy))
    notify("تم تحديث الحالة داخل العرض التجريبي فقط.")
  }

  function updateDelivery(orderId: string, status: DeliveryStatus) {
    const order = orders.find((item) => item.id === orderId)
    if (!order) return
    const orderStatus = status === "delivered" ? "delivered" : ["assigned", "on_way", "arrived"].includes(status) ? "out_for_delivery" : order.orderStatus
    updateOrder({ ...order, deliveryStatus: status, orderStatus })
    notify("تم تحديث حالة التوصيل في بيانات العرض.")
  }

  function completeDelivery(orderId: string, recipient: string, collectedAmount: number, paymentMethod: string, note: string, otpVerified = false, evidence?: DeliveryEvidence) {
    const order = orders.find((item) => item.id === orderId)
    if (!order) return
    const paidAmount = Math.min(order.total, order.paidAmount + Math.max(0, collectedAmount))
    const paymentStatus = paidAmount >= order.total ? "paid" : paidAmount > 0 ? "partially_paid" : "unpaid"
    updateOrder({
      ...order,
      orderStatus: "delivered",
      deliveryStatus: "delivered",
      paidAmount,
      paymentStatus,
      deliveryProof: { recipient, collectedAmount, paymentMethod, note, deliveredAt: new Date().toISOString(), otpVerified, evidence },
    })
    setProducts((current) => current.map((product) => {
      const delivered = order.items.filter((item) => item.productId === product.id).reduce((total, item) => total + item.quantity, 0)
      return delivered ? { ...product, stock: Math.max(0, product.stock - delivered), reserved: Math.max(0, product.reserved - delivered) } : product
    }))
    notify(`تم تسجيل تسليم ${orderId} تجريبيًا وتحديث التحصيل.`)
    log("التوصيل", `تسليم ${orderId} إلى ${recipient} وتحصيل ${formatCurrency(Math.max(0, collectedAmount))}`)
  }

  function failDelivery(orderId: string, reason: string, note: string) {
    setOrders((current) => current.map((order) => order.id === orderId
      ? { ...order, deliveryStatus: "failed", orderStatus: "ready", rejectionReason: note ? `${reason} — ${note}` : reason }
      : order))
    notify(`تم تسجيل تعذر تسليم ${orderId} في العرض التجريبي.`)
    log("التوصيل", `تعذر تسليم ${orderId}: ${reason}`)
  }

  function addPharmacy(pharmacy: Pharmacy) {
    setPharmacies((current) => [pharmacy, ...current])
    setCreditProfiles((current) => [...current, { pharmacyId: pharmacy.id, limit: 1500, termsDays: 30, frozen: false }])
    act("الصيدليات", `إضافة ${pharmacy.name}${pharmacy.status === "approved" ? " واعتمادها" : " بانتظار الاعتماد"}`, `تمت إضافة ${pharmacy.name}`)
  }

  function batchAction(batchId: string, action: BatchAction, note: string) {
    const batch = batches.find((item) => item.id === batchId)
    if (!batch) return
    const product = products.find((item) => item.id === batch.productId)
    setBatches((current) => current.map((item) => item.id === batchId ? { ...item, status: action } : item))
    if (action !== "discounted") setProducts((current) => current.map((item) => item.id === batch.productId ? { ...item, stock: Math.max(item.reserved, item.stock - batch.quantity) } : item))
    const verb = action === "discounted" ? "عرض بخصم" : action === "returned" ? "إرجاع للمورد" : "إتلاف"
    act("الصلاحية والتشغيلات", `${verb} للتشغيلة ${batch.batchNo} من ${product?.name ?? batch.productId} (${batch.quantity} عبوة)${note ? ` · ${note}` : ""}`, `تم ${verb} للتشغيلة ${batch.batchNo}`)
  }

  function decideReturn(id: string, decision: "approved" | "rejected", note: string) {
    const request = returns.find((item) => item.id === id)
    if (!request || request.status !== "pending") return
    setReturns((current) => current.map((item) => item.id === id ? { ...item, status: decision, decidedAt: new Date().toISOString(), decisionNote: note || (decision === "approved" ? "تم القبول" : "تم الرفض") } : item))
    if (decision === "approved") {
      if (restockableReasons.includes(request.reason)) setProducts((current) => current.map((product) => product.id === request.productId ? { ...product, stock: product.stock + request.quantity } : product))
      const amount = returnAmount(request.quantity, request.unitPrice)
      if (request.invoiceId) setInvoices((current) => current.map((invoice) => invoice.id === request.invoiceId ? applyCreditNote(invoice, amount) : invoice))
      act("المرتجعات", `قبول المرتجع ${id} وإصدار إشعار دائن بقيمة ${formatCurrency(amount)}`, `تم قبول ${id}`)
    } else act("المرتجعات", `رفض المرتجع ${id}${note ? `: ${note}` : ""}`, `تم رفض ${id}`)
  }

  function createReturn(request: NewReturn) {
    const next = Math.max(100, ...returns.map((item) => Number(item.id.replace("RET-", "")) || 0)) + 1
    setReturns((current) => [{ ...request, id: `RET-${next}`, requestedAt: new Date().toISOString(), status: "pending" }, ...current])
    act("المرتجعات", `تسجيل مرتجع RET-${next} من ${request.pharmacy}`, `تم تسجيل المرتجع RET-${next}`)
  }

  function createPurchaseOrders(list: NewPurchaseOrder[]) {
    let next = Math.max(3000, ...purchaseOrders.map((po) => Number(po.id.replace("PO-", "")) || 0))
    const created: PurchaseOrder[] = list.map((po) => ({ id: `PO-${++next}`, supplierId: po.supplierId, lines: po.lines, status: "sent", createdAt: new Date().toISOString(), expectedAt: expectedDate(suppliers.find((supplier) => supplier.id === po.supplierId)) }))
    setPurchaseOrders((current) => [...created, ...current])
    act("الموردون", `إرسال ${created.map((po) => po.id).join("، ")} إلى ${created.map((po) => suppliers.find((supplier) => supplier.id === po.supplierId)?.name).join("، ")}`, created.length > 1 ? `تم إنشاء ${created.length} أوامر شراء` : `تم إنشاء ${created[0]?.id ?? "أمر الشراء"}`)
  }

  function receivePurchaseOrder(poId: string, received: Record<string, number>) {
    const po = purchaseOrders.find((item) => item.id === poId)
    if (!po || po.status !== "sent") return
    setPurchaseOrders((current) => current.map((item) => item.id === poId ? { ...item, status: "received", receivedAt: new Date().toISOString(), lines: item.lines.map((line) => ({ ...line, received: received[line.productId] ?? 0 })) } : item))
    setProducts((current) => current.map((product) => received[product.id] ? { ...product, stock: product.stock + (received[product.id] ?? 0) } : product))
    const expiry = new Date(DEMO_NOW.getTime() + 540 * 86_400_000).toISOString().slice(0, 10)
    setBatches((current) => [...po.lines.filter((line) => (received[line.productId] ?? 0) > 0).map((line) => ({ id: `BT-${poId}-${line.productId}`, productId: line.productId, batchNo: `${poId.replace("PO-", "LT")}-${line.productId.slice(-3)}`, expiry, quantity: received[line.productId] ?? 0, location: "المستودع الرئيسي · منطقة الاستلام", status: "active" as const })), ...current])
    const units = Object.values(received).reduce((sum, value) => sum + value, 0)
    act("الموردون", `استلام ${poId}: ${units.toLocaleString("ar-SA")} عبوة أُضيفت للمخزون`, `تم استلام ${poId} وإضافة ${units.toLocaleString("ar-SA")} عبوة`)
  }

  function addSupplier(supplier: Supplier) {
    setSuppliers((current) => [...current, supplier])
    act("الموردون", `إضافة المورد ${supplier.name}`, `تمت إضافة ${supplier.name}`)
  }

  function updateCredit(pharmacyId: string, changes: Partial<CreditProfile>) {
    setCreditProfiles((current) => current.some((item) => item.pharmacyId === pharmacyId) ? current.map((item) => item.pharmacyId === pharmacyId ? { ...item, ...changes } : item) : [...current, { pharmacyId, limit: 1500, termsDays: 30, frozen: false, ...changes }])
    const name = pharmacies.find((pharmacy) => pharmacy.id === pharmacyId)?.name ?? pharmacyId
    act("الحدود الائتمانية", `تعديل حد ${name} إلى ${formatCurrency(changes.limit ?? 0)}${changes.frozen ? " مع إيقاف البيع الآجل" : ""}`, `تم تحديث الحد الائتماني لـ ${name}`)
  }

  function sendReminder(pharmacyId: string, channel: string) {
    setCreditProfiles((current) => current.map((item) => item.pharmacyId === pharmacyId ? { ...item, lastReminder: new Date().toISOString(), reminderChannel: channel } : item))
    const name = pharmacies.find((pharmacy) => pharmacy.id === pharmacyId)?.name ?? pharmacyId
    act("الحدود الائتمانية", `إرسال تذكير سداد إلى ${name} عبر ${channel}`, `تم إرسال التذكير إلى ${name} عبر ${channel}`)
  }

  function setIntegration(id: string, connected: boolean) {
    const target = integrations.find((item) => item.id === id)
    setIntegrations((current) => current.map((item) => item.id === id ? { ...item, status: connected ? "connected" : "available", lastSync: connected ? new Date().toISOString() : undefined } : item))
    if (target) act("التكاملات", `${connected ? "ربط" : "فصل"} ${target.name}`, connected ? `تم ربط ${target.name}` : `تم فصل ${target.name}`)
  }

  function openNotification(item: AppNotification) {
    setReadNotifications((current) => current.includes(item.id) ? current : [...current, item.id])
    setTab(item.tab)
    setFeedback("")
  }

  function applyStockTake(counts: StockCount[]) {
    setProducts((current) => current.map((product) => { const c = counts.find((x) => x.productId === product.id); return c ? { ...product, stock: Math.max(product.reserved, adjustedStock(c)) } : product }))
    log("جرد المخزون", "اعتمد تسوية الجرد")
  }

  function posSell(lines: { productId: string; quantity: number }[], customer: string, total: number) {
    setProducts((current) => current.map((product) => { const l = lines.find((x) => x.productId === product.id); return l ? { ...product, stock: product.stock - l.quantity } : product }))
    setVouchers((c) => [{ id: `V-${Date.now()}`, type: "receipt", amount: total, party: customer, note: "بيع مباشر", date: new Date().toISOString().slice(0, 10) }, ...c])
    log("البيع المباشر", `فاتورة مباشرة لـ ${customer} بقيمة ${total}`)
  }

  function custodyDeposit(agent: string, amount: number) {
    setVouchers((c) => [{ id: `V-${Date.now()}`, type: "receipt", amount, party: agent, note: "إيداع عهدة مندوب", date: new Date().toISOString().slice(0, 10) }, ...c])
    log("تسوية العهد", `أغلق عهدة ${agent} وأودع ${amount}`)
  }

  function renderCompanyContent() {
    if (tab === "overview") return <CompanyDashboard orders={orders} products={products} pharmacies={pharmacies} onNavigate={setTab} />
    if (tab === "orders") return <OrdersView orders={orders} onAdvance={advanceOrder} onReject={rejectOrder} />
    if (tab === "inventory") return <InventoryView products={products} onRestock={restock} onSaveProduct={saveProduct} />
    if (tab === "pharmacies") return <PharmaciesView pharmacies={pharmacies} onToggleStatus={togglePharmacy} onAdd={addPharmacy} />
    if (tab === "deliveries") return <CompanyDispatchView orders={orders} agents={demoDeliveryAgents} onAssign={assignDelivery} />
    if (tab === "invoices") return <InvoicesView invoices={invoices} orders={orders} />
    if (tab === "reports") return <ReportsView orders={orders} invoices={invoices} products={products} />
    if (tab === "archive") return <ArchiveView orders={[...orders, ...demoArchiveOrders]} pharmacies={pharmacies} agents={demoDeliveryAgents} />
    if (tab === "team") return <>{account?.kind === "company" && account.memberRole === "owner" && <CompanyInvitesPanel />}<CompanyTeamView /></>
    if (tab === "branches") return <BranchesView />
    if (tab === "offers") return <OffersView />
    if (tab === "expiry") return <ExpiryView batches={batches} products={products} onAction={batchAction} />
    if (tab === "returns") return <ReturnsView returns={returns} orders={allOrders} onDecide={decideReturn} onCreate={createReturn} />
    if (tab === "suppliers") return <SuppliersView suppliers={suppliers} purchaseOrders={purchaseOrders} products={products} onCreate={createPurchaseOrders} onReceive={receivePurchaseOrder} onAddSupplier={addSupplier} />
    if (tab === "credit") return <CreditView pharmacies={pharmacies} profiles={creditProfiles} orders={allOrders} onUpdate={updateCredit} onRemind={sendReminder} />
    if (tab === "integrations") return <IntegrationsView integrations={integrations} onConnect={(id) => setIntegration(id, true)} onDisconnect={(id) => setIntegration(id, false)} />
    if (tab === "security") return <SecurityView onLog={(text) => log("الأمان", text)} />
    if (tab === "stocktake") return <StockTakeView products={products} onApply={applyStockTake} />
    if (tab === "live") return <LiveOrdersView onLog={(text) => log("الطلبات الحية", text)} />
    if (tab === "pos") return <PosView products={products} onSell={posSell} />
    if (tab === "fleet") return <FleetView agents={demoDeliveryAgents} orders={orders} />
    if (tab === "livemap") return <LiveMapView agents={demoDeliveryAgents} orders={orders} />
    if (tab === "custody") return <CustodyView agents={demoDeliveryAgents} orders={orders} onDeposit={custodyDeposit} />
    if (tab === "treasury") return <TreasuryView vouchers={vouchers} opening={25000} onAdd={(v) => { setVouchers((c) => [v, ...c]); log("الخزينة", `سجل ${v.type === "receipt" ? "سند قبض" : "سند صرف"} ${v.amount}`) }} />
    if (tab === "expenses") return <ExpensesView expenses={expenses} revenue={invoices.reduce((t, i) => t + i.total, 0)} onAdd={(e) => { setExpenses((c) => [e, ...c]); log("المصروفات", `أضاف مصروف ${e.category} ${e.amount}`) }} />
    if (tab === "activity") return <ActivityView entries={activity} />
    if (tab === "assistant") return <AssistantView products={products} orders={allOrders} batches={batches} pharmacies={pharmacies} onNavigate={setTab} />
    return <SettingsView />
  }

  function renderPharmacyContent() {
    if (tab === "home") return <PharmacyHome pharmacyName={currentPharmacy.name} products={products} orders={pharmacyOrders} invoices={pharmacyInvoices} onAdd={addToCart} onNavigate={setTab} onReorder={reorderOrder} />
    if (tab === "catalog") return <PharmacyCatalog pharmacyName={currentPharmacy.name} products={products} cart={cart} query={catalogQuery} onQueryChange={setCatalogQuery} onAdd={addToCart} onNavigate={setTab} favorites={favorites} onToggleFavorite={toggleFavorite} offers={catalogOffers} />
    if (tab === "favorites") return <PharmacyFavorites products={products} favorites={favorites} lists={reorderLists} cart={cart} onToggleFavorite={toggleFavorite} onAdd={addToCart} onSaveList={saveReorderList} onUseList={useReorderList} onDeleteList={deleteReorderList} />
    if (tab === "cart") return <PharmacyCart products={products} cart={cart} onAdd={addToCart} onRemove={removeFromCart} onSubmit={submitOrder} pharmacyName={currentPharmacy.name} contactName="مها العتيبي" phone={currentPharmacy.contact} address={currentPharmacy.region} isSubmitting={false} offers={catalogOffers} />
    if (tab === "orders") return <PharmacyOrders orders={pharmacyOrders} agents={demoDeliveryAgents} onCancel={cancelPharmacyOrder} onReorder={reorderOrder} />
    if (tab === "tracking") return <PharmacyTracking orders={pharmacyOrders} returns={returns.filter((entry) => entry.pharmacy === currentPharmacy.name)} onRequestReturn={createReturn} />
    if (tab === "invoices") return <PharmacyInvoices invoices={pharmacyInvoices} orders={pharmacyOrders} />
    if (tab === "statement") return <PharmacyStatement invoices={pharmacyInvoices} creditLimit={creditProfiles.find((profile) => profile.pharmacyId === currentPharmacy.id)?.limit} />
    if (tab === "support") return <PharmacySupport />
    return <PharmacyAccount pharmacy={currentPharmacy} outstandingBalance={outstandingBalance} onNavigate={setTab} />
  }

  const content = isDriver
    ? <DeliveryView orders={orders} driverName={driverName} driverId={currentDriverId} agents={demoDeliveryAgents} onDriverChange={setDriverName} onStatusChange={updateDelivery} onComplete={completeDelivery} onFail={failDelivery} onOpenPharmacy={() => switchRole("pharmacy")} />
    : isPharmacy
      ? renderPharmacyContent()
      : renderCompanyContent()

  return (
    <div className={`app-shell demo-shell ${isPharmacy ? "is-pharmacy" : isDriver ? "is-driver" : "is-company"}`} dir="rtl">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="الشاعر للتوزيع الدوائي">
          <span className="brand-mark"><Activity aria-hidden="true" /></span>
          <span className="brand-copy"><strong>الشاعر</strong><small>للتوزيع الدوائي</small></span>
        </Link>
        <div className="workspace-switcher">
          <span className="workspace-icon">{isCompany ? <Building2 aria-hidden="true" /> : isDriver ? <Truck aria-hidden="true" /> : <Store aria-hidden="true" />}</span>
          <span><small>{isCompany ? "مساحة الشركة" : isDriver ? "حساب المندوب" : "حساب الصيدلية"}</small><strong>{accountTitle}</strong></span>
        </div>
        {!account && <div className="demo-role-control">
          <label htmlFor="demo-role-switch">تبديل واجهة العرض</label>
          <select id="demo-role-switch" value={activeRole} onChange={(event) => switchRole(event.target.value as DemoRole)}>
            <optgroup label="فريق الشركة"><option value="owner">مالك الشركة</option><option value="inventory">مسؤول المخزون</option><option value="orders">مسؤول الطلبات</option><option value="dispatcher">مسؤول التوصيل</option></optgroup>
            <optgroup label="واجهات العملاء"><option value="driver">مندوب التوصيل</option><option value="pharmacy">حساب الصيدلية</option></optgroup>
          </select>
          <small>{roleLabels[activeRole]} · دخول تجريبي سريع</small>
        </div>}
        <nav className="side-nav" aria-label="التنقل الرئيسي">
          {!isCompany && <span className="nav-caption">{isDriver ? "مسار التوصيل" : "مساحة الصيدلية"}</span>}
          {navItems.map((item, index) => {
            const Icon = item.icon
            const isActive = tab === item.id
            const caption = isCompany && item.group && item.group !== navItems[index - 1]?.group ? item.group : null
            return <Fragment key={item.id}>{caption && <span className="nav-caption nav-group-caption">{caption}</span>}<button type="button" className={isActive ? "nav-link active" : "nav-link"} aria-current={isActive ? "page" : undefined} onClick={() => { setTab(item.id); setFeedback("") }}>
              <Icon aria-hidden="true" /><span>{item.label}</span>{item.badge && <span className="nav-new-badge">{item.badge}</span>}{item.id === "orders" && orders.some((order) => order.orderStatus === "pending") && <span className="nav-dot" />}{item.id === "cart" && cartCount > 0 && <span className="nav-count">{cartCount}</span>}{item.id === "returns" && returns.some((entry) => entry.status === "pending") && <span className="nav-dot" />}
            </button></Fragment>
          })}
        </nav>
        <div className="sidebar-bottom">
          {account ? <>
            <div className="user-mini"><span className="user-avatar" aria-hidden="true">{(account.email || "?").slice(0, 1).toUpperCase()}</span><span><strong>{roleLabels[activeRole]}</strong><small dir="ltr">{account.email}</small></span></div>
            <button type="button" className="account-signout" onClick={signOut}><LogOut aria-hidden="true" /> تسجيل الخروج</button>
          </> : <>
          <Link className="demo-login-shortcut" to="/sign-in"><Users aria-hidden="true" /><span><strong>حسابات تجريبية</strong><small>دخول سريع لكل الواجهات</small></span></Link>
          <div className="sidebar-help"><span className="help-icon">i</span><div><strong>نسخة عرض تجريبية</strong><small>التغييرات لا تُحفظ</small></div></div>
          <div className="user-mini demo-user-mini"><span className="user-avatar" aria-hidden="true">{roleLabels[activeRole].slice(0, 1)}</span><span><strong>{roleLabels[activeRole]}</strong><small>demo@alshaer.local</small></span></div>
          </>}
        </div>
      </aside>

      <main className="main-area" id="main">
        <header className="topbar">
          <div className="topbar-title"><span className="eyebrow">الشاعر للتوزيع الدوائي · شركة واحدة</span><h1>{page.title}</h1><p>{page.subtitle}</p></div>
          <div className="topbar-actions">{isPharmacy && <PharmacyOtpBell pharmacyName={currentPharmacy.name} />}{isCompany && <NotificationCenter items={notifications} readIds={readNotifications} onOpen={openNotification} onMarkAll={() => setReadNotifications(notifications.map((item) => item.id))} />}{!account && <><span className="count-badge">واجهة تجريبية</span><Link className="subtle-button quick-login-button" to="/sign-in">اختيار حساب <Users aria-hidden="true" /></Link></>}</div>
        </header>
        <div className="company-data-notice demo-data-notice" role="note"><span className="company-data-notice-icon">i</span><p><strong>وضع العرض:</strong> البيانات توضيحية، وأي تعديل يظل مؤقتًا داخل هذه الجلسة.</p></div>
        {feedback && <div className="feedback-message" role="status" aria-live="polite"><span>✓</span>{feedback}<button type="button" onClick={() => setFeedback("")} aria-label="إخفاء الإشعار">×</button></div>}
        <div className="page-content">{isPharmacy && <PharmacyOtpAlerts pharmacyName={currentPharmacy.name} />}{content}</div>
        <footer className="app-footer"><span>الشاعر · مساحة عمليات موحّدة</span><span>نسخة عرض للعميل · لا توجد بيانات فعلية</span></footer>
      </main>
      {isPharmacy && <>
        <nav className="mobile-bottom-nav" aria-label="قائمة الصيدلية للجوال">
          {pharmacyNavigation.filter((item) => pharmacyMobilePrimary.includes(item.id)).map((item) => {
            const Icon = item.icon
            return <button key={item.id} type="button" className={tab === item.id ? "active" : ""} aria-current={tab === item.id ? "page" : undefined} onClick={() => openTab(item.id)}><span className="mobile-nav-icon"><Icon aria-hidden="true" />{item.id === "cart" && cartCount > 0 && <b>{cartCount}</b>}</span><small>{item.id === "tracking" ? "التتبع" : item.id === "catalog" ? "الكتالوج" : item.label}</small></button>
          })}
          <button type="button" className={mobileMoreOpen || !pharmacyMobilePrimary.includes(tab) ? "active" : ""} aria-expanded={mobileMoreOpen} onClick={() => setMobileMoreOpen(true)}><span className="mobile-nav-icon"><MoreHorizontal aria-hidden="true" /></span><small>المزيد</small></button>
        </nav>
        {mobileMoreOpen && <Modal title="المزيد من حساب الصيدلية" close={() => setMobileMoreOpen(false)} className="mobile-more-sheet">
          <div className="mobile-more-grid">{pharmacyNavigation.filter((item) => !pharmacyMobilePrimary.includes(item.id)).map((item) => { const Icon = item.icon; return <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => openTab(item.id)}><Icon aria-hidden="true" /><span>{item.label}</span></button> })}</div>
          {account ? <button type="button" className="account-signout" onClick={signOut}><LogOut aria-hidden="true" /> تسجيل الخروج</button> : <label className="mobile-role-switch" htmlFor="mobile-demo-role-switch">تبديل واجهة العرض<select id="mobile-demo-role-switch" value={activeRole} onChange={(event) => switchRole(event.target.value as DemoRole)}><optgroup label="فريق الشركة"><option value="owner">مالك الشركة</option><option value="inventory">مسؤول المخزون</option><option value="orders">مسؤول الطلبات</option><option value="dispatcher">مسؤول التوصيل</option></optgroup><optgroup label="واجهات العملاء"><option value="driver">مندوب التوصيل</option><option value="pharmacy">حساب الصيدلية</option></optgroup></select></label>}
        </Modal>}
      </>}
    </div>
  )
}
