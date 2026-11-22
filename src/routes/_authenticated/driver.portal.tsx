import { createFileRoute } from "@tanstack/react-router"
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query"
import { getDriverPortal } from "@/lib/driver.functions"
import { DriverPortal } from "@/components/wholesale/driver/driver-portal"

const driverPortalQuery = () => queryOptions({ queryKey: ["driver-portal"], queryFn: () => getDriverPortal() })

export const Route = createFileRoute("/_authenticated/driver/portal")({
  loader: ({ context }) => context.queryClient.ensureQueryData(driverPortalQuery()),
  head: () => ({
    meta: [
      { title: "حساب المندوب | الشاعر" },
      { name: "description", content: "الطلبات المسندة إليك وتأكيد التسليم والتحصيل." },
      { property: "og:title", content: "حساب المندوب | الشاعر" },
      { property: "og:description", content: "الطلبات المسندة إليك وتأكيد التسليم والتحصيل." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => {
    const { data } = useSuspenseQuery(driverPortalQuery())
    return <DriverPortal data={data} />
  },
})
