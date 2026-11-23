import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/company/sign-in")({
  beforeLoad: () => {
    throw redirect({ to: "/sign-in" })
  },
})
