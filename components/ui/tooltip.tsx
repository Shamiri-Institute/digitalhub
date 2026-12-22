"use client";

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { createContext, use, useId } from "react";

import { cn } from "#/lib/utils";

const TooltipProvider = TooltipPrimitive.Provider;

// Base UI leaves a tooltip out of the accessibility tree; the trigger points at the open popup so
// assistive technology reads the tooltip as the trigger's description.
const TooltipIdContext = createContext<string | undefined>(undefined);

function Tooltip(props: TooltipPrimitive.Root.Props) {
  return (
    <TooltipIdContext value={useId()}>
      <TooltipPrimitive.Root {...props} />
    </TooltipIdContext>
  );
}

function TooltipTrigger(props: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger aria-describedby={use(TooltipIdContext)} {...props} />;
}

function TooltipContent({
  className,
  align = "center",
  side = "top",
  sideOffset = 4,
  ...props
}: Omit<TooltipPrimitive.Popup.Props, "className"> &
  Pick<TooltipPrimitive.Positioner.Props, "align" | "side" | "sideOffset"> & {
    className?: string;
  }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          id={use(TooltipIdContext)}
          role="tooltip"
          className={cn(
            "z-50 max-w-xs origin-(--transform-origin) overflow-hidden whitespace-pre-line rounded-md bg-shamiri-black px-2.5 py-1.5 text-xs font-medium text-white shadow-lg transition-[opacity,scale] duration-100 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:opacity-0 data-instant:duration-0",
            className,
          )}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
