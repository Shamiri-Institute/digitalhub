import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "#/lib/utils";

const tones = {
  info: "text-shamiri-new-blue",
  warning: "text-shamiri-dark-orange",
} as const;

/** The one layout for whole-page states: not found, unavailable, offline and errors. */
export function StatusState({
  icon: Icon,
  tone = "info",
  title,
  children,
  actions,
  className,
}: {
  icon: LucideIcon;
  tone?: keyof typeof tones;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex w-full items-center justify-center px-6 py-20", className)}>
      <div className="flex max-w-sm flex-col items-center gap-5 text-center">
        <span
          aria-hidden
          className={cn(
            "grid size-14 place-items-center rounded-2xl bg-white shadow-panel",
            tones[tone],
          )}
        >
          <Icon className="size-7" />
        </span>
        <div className="space-y-2">
          <h1 className="text-balance text-2xl font-semibold text-shamiri-black">{title}</h1>
          <div className="text-pretty text-sm text-muted-foreground">{children}</div>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}

export function SupportEmail() {
  return (
    <a
      href="mailto:tech-support@shamiri.institute"
      className="font-medium text-shamiri-new-blue underline-offset-4 hover:underline"
    >
      tech-support@shamiri.institute
    </a>
  );
}
