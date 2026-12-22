import { TopBar } from "@/components/dashboard/top-bar"

export function App() {
  return (
    <div className="flex h-svh w-full flex-col overflow-hidden bg-background p-2 text-foreground sm:p-3">
      <div className="flex h-full w-full flex-col gap-2">
        <TopBar />
      </div>
    </div>
  )
}

export default App
