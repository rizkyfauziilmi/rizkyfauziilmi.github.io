import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockLine,
} from "@/components/ui/code-block"
import { useHighlightedCode } from "@/hooks/use-highlighted-code"

type HighlightedCodeProps = {
  value: string
  language: string
  wrap?: boolean
}

/** Read-only Shiki-highlighted code surface with line numbers. */
export function HighlightedCode({
  value,
  language,
  wrap = false,
}: HighlightedCodeProps) {
  const lines = useHighlightedCode(value, language)

  return (
    <CodeBlock className="h-full min-h-0 flex-1 rounded-none border-0 bg-transparent dark:bg-transparent">
      <CodeBlockContent
        lineNumbers
        wrap={wrap}
        aria-label={`${language} source`}
        className="h-full flex-1"
      >
        {lines.map((line, index) => (
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}
