import type * as React from "react";

import { cn } from "#/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-9 w-full rounded-lg pointer-coarse:h-11 border border-input bg-white px-3 py-1 text-sm shadow-xs transition-[border-color,box-shadow] duration-150 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-shamiri-placeholder hover:border-shamiri-text-grey focus-visible:border-shamiri-new-blue focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-shamiri-new-blue/20 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
