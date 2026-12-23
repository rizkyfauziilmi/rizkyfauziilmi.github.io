import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
        trigger:
          "tracking-tight hover:bg-tile data-popup-open:bg-sky data-popup-open:text-background data-popup-open:hover:bg-sky/90 data-popup-open:hover:text-background",
        tile: "bg-tile text-foreground hover:bg-tile/80 data-popup-open:bg-sky data-popup-open:text-background data-popup-open:hover:bg-sky/90 data-popup-open:hover:text-background",
        tileDanger: "bg-tile text-foreground hover:bg-rose/20 hover:text-rose",
        workspace:
          "bg-tile text-[10px] font-semibold text-muted-foreground hover:bg-tile/80 hover:text-foreground aria-pressed:bg-mint aria-pressed:text-primary-foreground aria-pressed:hover:bg-mint/85 aria-pressed:hover:text-primary-foreground",
        glass:
          "rounded-full text-muted-foreground hover:bg-transparent hover:text-foreground",
        windowControl:
          "cursor-pointer rounded-md text-primary transition-colors hover:bg-primary/10 focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        sessionLock:
          "border-sky/35 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--sky)_12%,transparent),color-mix(in_oklab,var(--card)_55%,transparent))] text-foreground shadow-[0_0_40px_-18px_var(--sky)] backdrop-blur-xl hover:border-sky/70 hover:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--sky)_20%,transparent),color-mix(in_oklab,var(--card)_70%,transparent))] hover:shadow-[0_0_48px_-14px_var(--sky)] focus-visible:border-sky/70 focus-visible:ring-sky/25 [&_svg]:text-sky",
        sessionLogout:
          "border-violet/35 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--violet)_12%,transparent),color-mix(in_oklab,var(--card)_55%,transparent))] text-foreground shadow-[0_0_40px_-18px_var(--violet)] backdrop-blur-xl hover:border-violet/70 hover:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--violet)_20%,transparent),color-mix(in_oklab,var(--card)_70%,transparent))] hover:shadow-[0_0_48px_-14px_var(--violet)] focus-visible:border-violet/70 focus-visible:ring-violet/25 [&_svg]:text-violet",
        sessionShutdown:
          "border-rose/35 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--rose)_12%,transparent),color-mix(in_oklab,var(--card)_55%,transparent))] text-foreground shadow-[0_0_40px_-18px_var(--rose)] backdrop-blur-xl hover:border-rose/70 hover:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--rose)_20%,transparent),color-mix(in_oklab,var(--card)_70%,transparent))] hover:shadow-[0_0_48px_-14px_var(--rose)] focus-visible:border-rose/70 focus-visible:ring-rose/25 [&_svg]:text-rose",
      },
      size: {
        auto: "h-auto",
        session:
          "aspect-square h-auto w-full flex-col gap-2.5 rounded-2xl px-3 py-4 text-center",
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
        dock: "size-11 rounded-[26%] transition-none [&_svg]:size-[46%]",
      },
      shape: {
        default: "",
        rounded: "rounded-lg",
        circle: "rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  shape = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, shape, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
