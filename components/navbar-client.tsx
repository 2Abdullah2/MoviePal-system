"use client"

import { useUser } from "@/contexts/user-context"
import { Navbar as NavbarComponent } from "./navbar"

export function Navbar() {
  const userContext = useUser()

  return <NavbarComponent {...userContext} />
}
