import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "#/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium leading-4 whitespace-nowrap transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-shamiri-new-blue bg-shamiri-new-light-blue text-shamiri-new-blue border-blue-border",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "text-shamiri-light-red bg-shamiri-light-red-background-base/10 border-red-border",
        outline: "text-foreground",
        "outline-solid": "border-grey-border bg-transparent text-foreground",
        "shamiri-green": "bg-shamiri-light-green border-green-border text-shamiri-green",
        warning:
          "bg-shamiri-light-orange/10 border-shamiri-light-orange/30 text-shamiri-dark-orange",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
