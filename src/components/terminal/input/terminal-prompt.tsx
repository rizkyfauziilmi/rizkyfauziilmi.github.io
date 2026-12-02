import { InputGroupAddon, InputGroupText } from "@/components/ui/input-group";

import { getCompactPrompt } from "../shared";

export function TerminalPrompt({ prompt }: { prompt: string }) {
  return (
    <InputGroupAddon
      variant="none-style"
      className="absolute top-0 left-0 z-10 text-base leading-6 whitespace-nowrap sm:text-sm sm:leading-5"
    >
      <InputGroupText className="text-base text-orange-200 sm:text-sm">
        <span data-prompt="compact" className="sm:hidden">
          {getCompactPrompt(prompt)}
        </span>
        <span data-prompt="full" className="hidden sm:inline">
          {prompt}
        </span>
      </InputGroupText>
    </InputGroupAddon>
  );
}
