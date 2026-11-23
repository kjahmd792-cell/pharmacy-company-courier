import { createFileRoute, redirect } from "@tanstack/react-router"
import { AccountSetup } from "@/components/account-setup"
import { accountQueryOptions } from "@/lib/account.functions"

export const Route = createFileRoute("/_authenticated/account")({
  beforeLoad: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQueryOptions())
    if (account.kind === "company") throw redirect({ to: "/company" })
    if (account.kind === "pharmacy") throw redirect({ to: "/pharmacy" })
    if (account.kind === "driver") throw redirect({ to: "/driver" })
  },
  head: () => ({
    meta: [
      { title: "إعداد الحساب | الشاعر" },
      { name: "description", content: "اختر نوع حسابك: صيدلية أو شركة توزيع أو انضمام برمز دعوة." },
      { property: "og:title", content: "إعداد الحساب | الشاعر" },
      { property: "og:description", content: "اختر نوع حسابك: صيدلية أو شركة توزيع أو انضمام برمز دعوة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountSetup,
})
