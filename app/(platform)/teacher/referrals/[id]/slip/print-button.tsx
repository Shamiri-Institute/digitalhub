"use client";

import { Button } from "#/components/ui/button";

export function PrintButton() {
  return (
    <Button type="button" variant="brand" className="print:hidden" onClick={() => window.print()}>
      Print
    </Button>
  );
}
