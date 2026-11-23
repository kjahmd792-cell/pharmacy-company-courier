import { createFileRoute, redirect } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { WholesaleApp } from "@/components/wholesale/wholesale-app"
import { accountQueryOptions } from "@/lib/account.functions"

export const Route = createFileRoute("/_authenticated/driver")({
  beforeLoad: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQueryOptions())
    if (account.kind !== "driver") throw redirect({ to: "/account" })
  },
  head: () => ({
    meta: [
      { title: "تطبيق المندوب | الشاعر للتوزيع الدوائي" },
      { name: "description", content: "مسار التوصيل اليومي وإثبات التسليم والتحصيل." },
      { property: "og:title", content: "تطبيق المندوب | الشاعر للتوزيع الدوائي" },
      { property: "og:description", content: "مسار التوصيل اليومي وإثبات التسليم والتحصيل." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
})

function Page() {
  const { data: account } = useSuspenseQuery(accountQueryOptions())
  return <WholesaleApp initialRole="driver" account={account} />
}
