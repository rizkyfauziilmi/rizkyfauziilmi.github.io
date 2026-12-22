import { Bluetooth, Plane, Wifi } from "lucide-react"

import { Card } from "@/components/ui/card"

import { CalendarMenu } from "./calendar-menu"
import { ControlCenterMenu } from "./control-center-menu"
import { WorkspaceSwitcher } from "./workspace-switcher"

function StatusIcons() {
  return (
    <div className="hidden items-center gap-2.5 text-muted-foreground sm:flex">
      <Wifi className="size-3.5" />
      <Bluetooth className="size-3.5" />
      <Plane className="size-3.5 rotate-45" />
    </div>
  )
}

export function TopBar() {
  return (
    <header>
      <Card className="h-11 flex-row items-center justify-between gap-2 rounded-2xl bg-card px-3 py-0 ring-1 ring-foreground/5">
        <CalendarMenu />
        <WorkspaceSwitcher />
        <div className="flex items-center gap-2">
          <StatusIcons />
          <ControlCenterMenu />
        </div>
      </Card>
    </header>
  )
}
