import { createFileRoute } from "@tanstack/react-router"
import { AuthForm } from "@/components/auth-form"

export const Route = createFileRoute("/sign-up")({
  head: () => ({
    meta: [
      { title: "إنشاء حساب | الشاعر" },
      { name: "description", content: "أنشئ حسابًا في منصة الشاعر للتوزيع الدوائي." },
      { property: "og:title", content: "إنشاء حساب | الشاعر" },
      { property: "og:description", content: "أنشئ حسابًا في منصة الشاعر للتوزيع الدوائي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AuthForm mode="sign-up" />,
})
