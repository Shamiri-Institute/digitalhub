import { cva } from "class-variance-authority";

const press = "active:scale-[0.97] active:duration-75";

// Outside button.tsx, a client module, so server components can call it.
export const buttonVariants = cva(
  "relative touch-target inline-flex items-center justify-center rounded-lg text-sm font-medium select-none transition-[background-color,border-color,box-shadow,color,opacity,scale] duration-150 ease-out-quint focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 shrink-0",
  {
    variants: {
      variant: {
        base: "",
        default: `bg-primary text-primary-foreground shadow-sm hover:bg-primary/88 ${press}`,
        brand: `bg-shamiri-new-blue text-white shadow-button-brand hover:bg-shamiri-new-blue-hover active:bg-shamiri-new-blue-active ${press}`,
        destructive: `bg-shamiri-light-red text-white shadow-sm hover:bg-shamiri-light-red/90 ${press}`,
        outline: `border border-shamiri-light-grey bg-white text-shamiri-black shadow-xs hover:border-shamiri-text-grey/40 hover:bg-background-secondary ${press}`,
        secondary: `bg-secondary text-secondary-foreground hover:bg-shamiri-light-grey/70 ${press}`,
        ghost: "text-shamiri-new-blue hover:bg-accent",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        base: "",
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-[0.8125rem]",
        lg: "h-10 px-6",
        icon: "size-9",
      },
      active: {
        default: "",
        scale: press,
      },
    },
    defaultVariants: {
      variant: "brand",
      size: "default",
      active: "default",
    },
  },
);
