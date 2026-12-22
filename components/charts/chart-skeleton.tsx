import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export const CHART_STRIP_CLASS =
  "flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 scroll-px-4 pt-5 pb-2 no-scrollbar overscroll-x-contain [&>*]:w-[82%] [&>*]:shrink-0 [&>*]:snap-start sm:mx-0 sm:px-0 sm:py-5 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible xl:grid-cols-4 sm:[&>*]:w-auto";

export default function ChartSkeleton() {
  return (
    <Card>
      <CardHeader className="border-b border-dashed px-4 py-[14px]">
        <CardTitle className="flex h-5 items-center">
          <div className="h-2.5 w-32 rounded-full bg-shamiri-light-grey" />
        </CardTitle>
      </CardHeader>
      <CardContent className="h-[240px] pt-6 sm:h-[260px] lg:h-[275px]">
        <div className="flex h-full max-w-sm animate-pulse flex-col justify-end rounded border border-shamiri-light-grey p-4 shadow-sm md:p-6">
          <div className="flex h-full items-end gap-4 pt-2 sm:gap-6">
            <div className="h-[75%] w-full rounded-t-lg bg-shamiri-light-grey" />
            <div className="h-[45%] w-full rounded-t-lg bg-shamiri-light-grey" />
            <div className="h-[30%] w-full rounded-t-lg bg-shamiri-light-grey" />
            <div className="h-[65%] w-full rounded-t-lg bg-shamiri-light-grey" />
            <div className="h-[90%] w-full rounded-t-lg bg-shamiri-light-grey" />
            <div className="h-[70%] w-full rounded-t-lg bg-shamiri-light-grey" />
            <div className="h-[45%] w-full rounded-t-lg bg-shamiri-light-grey" />
          </div>
          <span className="sr-only">Loading...</span>
        </div>
      </CardContent>
    </Card>
  );
}
