import type { CSSProperties, RefObject } from "react";

import { cn } from "@/lib/utils";

import { PROMPT_INDENT_CLASSNAME } from "../shared";

interface CaretMirrorProps {
  mirrorRef: RefObject<HTMLDivElement | null>;
  prefixRef: RefObject<HTMLSpanElement | null>;
  markerRef: RefObject<HTMLSpanElement | null>;
  className: string;
  indentStyle: CSSProperties;
}

export function CaretMirror({
  mirrorRef,
  prefixRef,
  markerRef,
  className,
  indentStyle,
}: CaretMirrorProps) {
  return (
    <div
      ref={mirrorRef}
      aria-hidden
      className={cn(
        className,
        PROMPT_INDENT_CLASSNAME,
        // Invisible still participates in layout, so the marker can be measured.
        // Wrapping must match the textarea or the marker lands on the wrong line.
        "pointer-events-none invisible absolute inset-0 whitespace-pre-wrap",
      )}
      style={indentStyle}
    >
      {/* prefix holds text before the caret; the zero-width marker marks its cell. */}
      <span ref={prefixRef} />
      <span ref={markerRef} className="inline-block h-lh w-0 align-bottom" />
    </div>
  );
}
