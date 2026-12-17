import Link from "next/link";

import { cn } from "#/lib/utils";

export type LinkTab = { key: string; label: string; href: string; count?: number };

/** Tabs that are links, so the chosen tab lives in the URL. */
export function LinkTabs({
  label,
  tabs,
  current,
}: {
  label: string;
  tabs: LinkTab[];
  current: string;
}) {
  return (
    <nav
      aria-label={label}
      className="flex overflow-x-auto rounded-md border bg-background-secondary p-1 text-shamiri-text-dark-grey"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? "page" : undefined}
          className={cn(
            "flex items-center gap-2 rounded px-3 py-1.5 text-sm text-nowrap transition-colors hover:text-shamiri-black",
            tab.key === current && "border bg-white text-shamiri-black shadow-sm",
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="text-xs tabular-nums text-shamiri-text-grey">{tab.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
