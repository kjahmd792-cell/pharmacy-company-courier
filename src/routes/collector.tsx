import { createFileRoute } from "@tanstack/react-router"
import { CollectorApp } from "@/components/wholesale/collector/collector-app"

export const Route = createFileRoute("/collector")({
  head: () => ({
    meta: [
      { title: "تطبيق المحصّل | الشاعر" },
      { name: "description", content: "جولة تحصيل مستحقات الصيدليات وسندات القبض وإيداع العهدة." },
      { property: "og:title", content: "تطبيق المحصّل | الشاعر" },
      { property: "og:description", content: "جولة تحصيل مستحقات الصيدليات وسندات القبض وإيداع العهدة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CollectorApp,
})
