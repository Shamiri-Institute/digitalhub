import type * as React from "react";

import { cn } from "#/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-[60px] w-full rounded-lg border border-input bg-white px-3 py-2 text-sm shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-shamiri-placeholder hover:border-shamiri-placeholder/60 focus-visible:border-shamiri-new-blue focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-shamiri-new-blue/20 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
