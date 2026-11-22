// Fixed test accounts used by the development-only quick sign-in buttons.
// Only these two keys are accepted; the client never supplies an email.
export const devAccounts = {
  pharmacy: { email: "pharmacy.test@demo.example.com", redirectTo: "/pharmacy/portal" },
  driver: { email: "driver.test@demo.example.com", redirectTo: "/driver/portal" },
} as const

export type DevAccountKey = keyof typeof devAccounts

export function resolveDevAccount(key: unknown) {
  if (key !== "pharmacy" && key !== "driver") return null
  return devAccounts[key]
}
