import { cn } from "@/lib/utils";

import {
  getPromptIndentStyle,
  LINE_CLASSNAME,
  PROMPT_INDENT_CLASSNAME,
} from "../shared";
import { CommandHighlight } from "./command-highlight";
import { TerminalPrompt } from "./terminal-prompt";

interface TerminalInputLineProps {
  text: string;
  prompt: string;
}

export function TerminalInputLine({ text, prompt }: TerminalInputLineProps) {
  return (
    <div className="relative w-full min-w-0">
      <TerminalPrompt prompt={prompt} />
      <div
        className={cn(LINE_CLASSNAME, PROMPT_INDENT_CLASSNAME, "min-w-0")}
        style={getPromptIndentStyle(prompt)}
      >
        <CommandHighlight value={text} />
      </div>
    </div>
  );
}
