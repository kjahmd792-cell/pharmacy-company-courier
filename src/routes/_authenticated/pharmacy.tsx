import { createFileRoute, redirect } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { WholesaleApp } from "@/components/wholesale/wholesale-app"
import { accountQueryOptions } from "@/lib/account.functions"

export const Route = createFileRoute("/_authenticated/pharmacy")({
  beforeLoad: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQueryOptions())
    if (account.kind !== "pharmacy") throw redirect({ to: "/account" })
  },
  head: () => ({
    meta: [
      { title: "بوابة الصيدلية | الشاعر" },
      { name: "description", content: "كتالوج الشركة وسلة الطلبات ومتابعة التوصيل لصيدليتك." },
      { property: "og:title", content: "بوابة الصيدلية | الشاعر" },
      { property: "og:description", content: "كتالوج الشركة وسلة الطلبات ومتابعة التوصيل لصيدليتك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
})

function Page() {
  const { data: account } = useSuspenseQuery(accountQueryOptions())
  return <WholesaleApp initialRole="pharmacy" account={account} />
}
