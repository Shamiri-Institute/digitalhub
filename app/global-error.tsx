"use client";

import "./globals.css";
import { ErrorState } from "#/components/common/error-state";

// Replaces the root layout, so it brings its own document and styles.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center bg-background-secondary font-sans antialiased">
        <ErrorState error={error} retry={() => window.location.reload()} />
      </body>
    </html>
  );
}
