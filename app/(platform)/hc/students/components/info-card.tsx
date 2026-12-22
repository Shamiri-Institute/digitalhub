import { Card, CardContent, CardHeader, CardTitle } from "#/components/ui/card";

export default function InfoCard({ content, title }: { content?: number; title: string }) {
  return (
    <Card>
      <CardHeader className="border-b border-dashed px-4 py-[14px] text-base">
        <CardTitle as="h2" className="font-semibold leading-6 text-shamiri-black">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-3">
        <div className="font-heading text-2xl font-semibold tabular-nums text-shamiri-black">
          {content !== undefined ? content.toLocaleString("en-KE") : undefined}
        </div>
      </CardContent>
    </Card>
  );
}
