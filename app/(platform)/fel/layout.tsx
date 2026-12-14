import type React from "react";

export default function FellowLayout({ children }: { children: React.ReactNode }) {
  return <div className="w-full bg-white">{children}</div>;
}
