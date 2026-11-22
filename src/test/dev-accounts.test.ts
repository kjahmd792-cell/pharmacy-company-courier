import { describe, expect, it } from "vitest"
import { resolveDevAccount } from "@/lib/dev-accounts"

describe("dev quick sign-in accounts", () => {
  it("only accepts the pharmacy and driver test accounts", () => {
    expect(resolveDevAccount("pharmacy")?.email).toBe("pharmacy.test@demo.example.com")
    expect(resolveDevAccount("driver")?.email).toBe("driver.test@demo.example.com")
    expect(resolveDevAccount("company")).toBeNull()
    expect(resolveDevAccount("owner@demo.local")).toBeNull()
  })
})
