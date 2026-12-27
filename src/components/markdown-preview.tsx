import * as React from "react"
import Markdown, {
  defaultUrlTransform,
  type Components,
  type ExtraProps,
  type UrlTransform,
} from "react-markdown"
import rehypeRaw from "rehype-raw"
import rehypeSanitize from "rehype-sanitize"
import remarkGfm from "remark-gfm"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { decodeHash, rehypeHeadingAnchors } from "@/lib/common/markdown"
import { cn } from "@/lib/utils"

type MarkdownPreviewProps = {
  markdown: string
  /**
   * Optional link handler. When provided, links render as buttons and route
   * through this callback while hash links scroll within the page. When
   * omitted, links render as anchors and external HTTP(S) links open in a new
   * tab.
   */
  onNavigate?: (url: string) => void
  /** Optional URL resolver applied before the safe URL transform. */
  resolveUrl?: (url: string) => string
  /**
   * When set, images under this URL prefix render as framed content while
   * other images render as inline badges (used for repository README assets).
   */
  assetPrefix?: string
}

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

const HEADING_CLASS: Record<HeadingLevel, string> = {
  1: "mt-8 mb-4 scroll-mt-6 font-heading text-3xl font-semibold tracking-tight first:mt-0",
  2: "mt-8 mb-3 scroll-mt-6 border-b border-border/70 pb-2 font-heading text-2xl font-semibold tracking-tight",
  3: "mt-6 mb-2 scroll-mt-6 font-heading text-lg font-semibold tracking-tight",
  4: "mt-5 mb-2 scroll-mt-6 font-heading text-base font-semibold",
  5: "mt-4 mb-2 scroll-mt-6 text-sm font-semibold",
  6: "mt-4 mb-2 scroll-mt-6 text-sm font-semibold text-muted-foreground",
}

function withoutNode<T extends { node?: unknown }>(props: T): Omit<T, "node"> {
  const { node, ...rest } = props
  void node
  return rest
}

function getTextContent(children: React.ReactNode): string {
  if (typeof children === "string" || typeof children === "number") {
    return String(children)
  }
  if (Array.isArray(children)) {
    return children.map(getTextContent).join("")
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return getTextContent(children.props.children)
  }
  return ""
}

function getAlignClass(node?: ExtraProps["node"]): string | undefined {
  const align = node?.properties?.align
  if (align === "center") return "text-center"
  if (align === "right") return "text-right"
  return undefined
}

type ReadmeHeadingProps = React.ComponentProps<"h2"> &
  ExtraProps & { tag: HeadingTag; level: HeadingLevel }

/** Renders a markdown heading with the precomputed GitHub-style anchor id. */
function MarkdownHeading({
  tag: Tag,
  level,
  node,
  children,
  className,
  ...props
}: ReadmeHeadingProps) {
  const id = typeof node?.properties?.id === "string" ? node.properties.id : ""
  return (
    <Tag
      {...props}
      id={id || undefined}
      className={cn(HEADING_CLASS[level], getAlignClass(node), className)}
    >
      {children}
    </Tag>
  )
}

const REMARK_PLUGINS = [remarkGfm]
const REHYPE_PLUGINS = [rehypeRaw, rehypeSanitize, rehypeHeadingAnchors]

const STATIC_COMPONENTS: Components = {
  h1: (props) => <MarkdownHeading tag="h1" level={1} {...props} />,
  h2: (props) => <MarkdownHeading tag="h2" level={2} {...props} />,
  h3: (props) => <MarkdownHeading tag="h3" level={3} {...props} />,
  h4: (props) => <MarkdownHeading tag="h4" level={4} {...props} />,
  h5: (props) => <MarkdownHeading tag="h5" level={5} {...props} />,
  h6: (props) => <MarkdownHeading tag="h6" level={6} {...props} />,
  p: ({ node, ...props }) => (
    <p
      {...props}
      className={cn(
        "my-3 text-sm leading-relaxed text-foreground/85",
        getAlignClass(node),
        props.className
      )}
    />
  ),
  div: ({ node, ...props }) => (
    <div {...props} className={cn(getAlignClass(node), props.className)} />
  ),
  pre: (props) => {
    const rest = withoutNode(props)
    return (
      <pre
        {...rest}
        className={cn(
          "my-4 overflow-x-auto rounded-xl border border-border bg-inset p-4 font-mono text-xs leading-relaxed [&_code]:rounded-none [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-xs [&_code]:text-foreground",
          rest.className
        )}
      />
    )
  },
  code: (props) => {
    const rest = withoutNode(props)
    return (
      <code
        {...rest}
        className={cn(
          "rounded-md border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground",
          rest.className
        )}
      />
    )
  },
  blockquote: (props) => {
    const rest = withoutNode(props)
    return (
      <blockquote
        {...rest}
        className={cn(
          "my-4 border-l-2 border-primary/60 bg-muted/30 py-2 pr-3 pl-4 text-sm text-muted-foreground [&>p]:my-0",
          rest.className
        )}
      />
    )
  },
  ul: (props) => {
    const rest = withoutNode(props)
    const taskList = rest.className?.includes("contains-task-list")
    return (
      <ul
        {...rest}
        className={cn(
          "my-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/85 [&_ol]:my-1 [&_ul]:my-1",
          taskList && "list-none pl-0",
          rest.className
        )}
      />
    )
  },
  ol: (props) => {
    const rest = withoutNode(props)
    return (
      <ol
        {...rest}
        className={cn(
          "my-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/85 [&_ol]:my-1 [&_ul]:my-1",
          rest.className
        )}
      />
    )
  },
  li: (props) => {
    const rest = withoutNode(props)
    return (
      <li
        {...rest}
        className={cn(
          "pl-1 [&>input]:mr-2 [&>input]:align-middle [&>p]:my-1",
          rest.className
        )}
      />
    )
  },
  input: (props) => {
    const { checked, disabled, className } = withoutNode(props)
    return (
      <Checkbox
        disabled={disabled}
        defaultChecked={Boolean(checked)}
        className={cn("mr-1.5 size-3.5 align-middle", className)}
      />
    )
  },
  table: (props) => {
    const rest = withoutNode(props)
    return (
      <div className="my-4 overflow-x-auto rounded-xl border border-border">
        <Table
          {...rest}
          className={cn("border-collapse text-left", rest.className)}
        />
      </div>
    )
  },
  thead: (props) => {
    const rest = withoutNode(props)
    return (
      <TableHeader {...rest} className={cn("bg-muted/50", rest.className)} />
    )
  },
  tbody: (props) => {
    const rest = withoutNode(props)
    return <TableBody {...rest} />
  },
  tr: (props) => {
    const rest = withoutNode(props)
    return (
      <TableRow
        {...rest}
        className={cn(
          "border-b border-border/70 hover:bg-transparent",
          rest.className
        )}
      />
    )
  },
  th: (props) => {
    const rest = withoutNode(props)
    return (
      <TableHead
        {...rest}
        className={cn(
          "px-3 py-2 text-xs font-semibold text-foreground",
          rest.className
        )}
      />
    )
  },
  td: (props) => {
    const rest = withoutNode(props)
    return (
      <TableCell
        {...rest}
        className={cn(
          "px-3 py-2 align-top text-sm whitespace-normal text-foreground/85",
          rest.className
        )}
      />
    )
  },
  hr: (props) => {
    const { className } = withoutNode(props)
    return <Separator className={cn("my-6 bg-border", className)} />
  },
  section: (props) => {
    const rest = withoutNode(props)
    return (
      <section
        {...rest}
        className={cn(
          "mt-8 border-t border-border pt-4 text-xs text-muted-foreground",
          rest.className
        )}
      />
    )
  },
}

/**
 * Shared sanitized GitHub-flavored Markdown preview used by project READMEs
 * and the Code app. Renders semantic HTML through shadcn primitives, strips
 * unsafe links/scripts, and optionally routes link clicks through `onNavigate`.
 */
export function MarkdownPreview({
  markdown,
  onNavigate,
  resolveUrl,
  assetPrefix,
}: MarkdownPreviewProps) {
  const urlTransform = React.useCallback<UrlTransform>(
    (url) => defaultUrlTransform(resolveUrl ? resolveUrl(url) : url),
    [resolveUrl]
  )

  const components = React.useMemo<Components>(
    () => ({
      ...STATIC_COMPONENTS,
      a: (props) => {
        const { href, children, title } = withoutNode(props)
        const url = href ?? ""
        const textContent = getTextContent(children)
        const imageOnly =
          !textContent.trim() && React.Children.count(children) > 0
        if (!url) return <span>{children}</span>

        const linkClassName = imageOnly
          ? "m-0 inline-flex h-auto max-w-full p-0 align-middle hover:bg-transparent"
          : "inline h-auto max-w-full p-0 align-baseline text-sm font-normal whitespace-normal"

        if (onNavigate) {
          const handleClick = () => {
            if (url.startsWith("#")) {
              document
                .getElementById(decodeHash(url))
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
              return
            }
            onNavigate(url)
          }

          return (
            <Button
              type="button"
              variant={imageOnly ? "ghost" : "link"}
              size="auto"
              title={title}
              className={linkClassName}
              onClick={handleClick}
            >
              {children}
            </Button>
          )
        }

        const external = /^https?:/i.test(url)
        return (
          <Button
            nativeButton={false}
            variant={imageOnly ? "ghost" : "link"}
            size="auto"
            title={title}
            render={
              <a
                href={url}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
              />
            }
            className={linkClassName}
          >
            {children}
            {external && <span className="sr-only"> (opens in a new tab)</span>}
          </Button>
        )
      },
      img: (props) => {
        const { src, alt, className, ...rest } = withoutNode(props)
        if (!src) return null
        const inlineBadge = assetPrefix ? !src.startsWith(assetPrefix) : false
        return (
          <img
            {...rest}
            src={src}
            alt={alt ?? ""}
            loading="lazy"
            className={cn(
              inlineBadge
                ? "inline-block h-5 w-auto align-middle"
                : "mx-auto my-3 h-auto max-w-full rounded-xl border border-border/70 bg-card shadow-sm",
              className
            )}
          />
        )
      },
    }),
    [assetPrefix, onNavigate]
  )

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
      <Markdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        urlTransform={urlTransform}
        components={components}
      >
        {markdown}
      </Markdown>
    </div>
  )
}
