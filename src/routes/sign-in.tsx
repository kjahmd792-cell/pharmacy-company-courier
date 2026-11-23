import { createFileRoute } from "@tanstack/react-router"
import { AuthForm } from "@/components/auth-form"

export const Route = createFileRoute("/sign-in")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | الشاعر" },
      { name: "description", content: "سجّل الدخول إلى منصة الشاعر للشركات والصيدليات والمناديب." },
      { property: "og:title", content: "تسجيل الدخول | الشاعر" },
      { property: "og:description", content: "سجّل الدخول إلى منصة الشاعر للشركات والصيدليات والمناديب." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AuthForm mode="sign-in" />,
})
