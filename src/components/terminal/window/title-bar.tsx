import { AppIcon } from "./app-icon";
import { AppTitle } from "./app-title";
import { TERMINAL_TITLE } from "../shared";
import { WindowDecoration } from "./window-decoration";

export function TitleBar() {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2 sm:px-4">
      <AppIcon />
      <AppTitle title={TERMINAL_TITLE} />
      <WindowDecoration />
    </div>
  );
}
