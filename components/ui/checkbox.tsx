"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";

import { cn } from "#/lib/utils";

function Checkbox({
  className,
  checked,
  ...props
}: Omit<CheckboxPrimitive.Root.Props, "className" | "checked" | "indeterminate"> & {
  className?: string;
  checked?: boolean | "indeterminate";
}) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      // As a button the control takes the id, so a `<Label htmlFor>` names it and not the hidden input.
      nativeButton
      render={(buttonProps) => <button type="button" {...buttonProps} />}
      checked={checked === undefined ? undefined : checked === true}
      indeterminate={checked === "indeterminate"}
      className={cn(
        "peer relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[0.3125rem] border border-shamiri-placeholder/70 bg-white shadow-xs transition-[background-color,border-color] duration-100 after:absolute after:-inset-1 hover:border-shamiri-text-grey focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:ring-offset-1 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-checked:border-shamiri-new-blue data-checked:bg-shamiri-new-blue data-checked:text-white data-indeterminate:border-shamiri-new-blue data-indeterminate:bg-shamiri-new-blue data-indeterminate:text-white",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        className="flex items-center justify-center text-current"
        render={(indicatorProps, state) => (
          <span {...indicatorProps}>
            {state.indeterminate ? (
              <Minus className="size-3" strokeWidth={3} />
            ) : (
              <Check className="size-3" strokeWidth={3} />
            )}
          </span>
        )}
      />
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
