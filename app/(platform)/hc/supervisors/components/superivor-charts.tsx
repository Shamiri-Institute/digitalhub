"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  fetchSupervisorDataCompletenessData,
  SessionRatingAverages,
  SupervisorAttendanceData,
  SupervisorDropoutReasonsGraphData,
} from "#/app/(platform)/hc/supervisors/actions";
import { CHART_STRIP_CLASS } from "#/components/charts/chart-skeleton";
import { categoryColor, sessionLabel } from "#/components/charts/constants";
import ChartCard from "#/components/ui/chart-card";
import { SUPERVISOR_DROP_OUT_REASONS } from "#/lib/app-constants/constants";

function formatSupervisorTick(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0] ?? "";
  const lastInitial = parts.length > 1 ? ` ${parts[parts.length - 1]?.[0] ?? ""}.` : "";
  const combined = `${first}${lastInitial}`;
  return combined.length > 12 ? `${combined.slice(0, 11)}…` : combined;
}

export default function SupervisorCharts({
  attendanceData,
  dropoutData,
  supervisorDataCompletenessPercentage,
  supervisorsSessionRatings,
}: {
  attendanceData: SupervisorAttendanceData[];
  dropoutData: SupervisorDropoutReasonsGraphData[];
  supervisorDataCompletenessPercentage: Awaited<
    ReturnType<typeof fetchSupervisorDataCompletenessData>
  >;
  supervisorsSessionRatings: SessionRatingAverages[];
}) {
  const formattedAttendanceData = attendanceData.map((session) => ({
    supervisor_name: session.supervisor_name,
    attended: session.attended,
  }));

  return (
    <div className={CHART_STRIP_CLASS}>
      <ChartCard title="Attendances" showCardFooter={false}>
        {formattedAttendanceData?.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              width={307}
              height={307}
              data={formattedAttendanceData}
              aria-label="Attendances"
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="supervisor_name"
                tickFormatter={(value) => formatSupervisorTick(String(value))}
                interval={0}
                minTickGap={2}
                tick={{ fontSize: 11 }}
              />
              <YAxis dataKey="attended" allowDecimals={false} />
              <Tooltip labelFormatter={(value) => String(value)} />
              <Bar dataKey="attended" fill="var(--color-shamiri-graph-blue)" name="Attended" />
            </BarChart>
          </ResponsiveContainer>
        ) : null}
      </ChartCard>
      <ChartCard title="Drop out reasons" showCardFooter={false}>
        {dropoutData.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart width={307} height={307} aria-label="Drop out reasons">
              <Pie
                isAnimationActive={false}
                data={dropoutData.map((reason) => ({
                  ...reason,
                  fill: categoryColor(reason.name, SUPERVISOR_DROP_OUT_REASONS),
                }))}
                dataKey="value"
                nameKey="name"
                startAngle={90}
                endAngle={450}
                outerRadius="82%"
                innerRadius="58%"
              >
                <Label
                  position="center"
                  className="fill-shamiri-black text-2xl font-semibold leading-8"
                >
                  {dropoutData.reduce((acc, val) => acc + val.value, 0)}
                </Label>
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        ) : null}
      </ChartCard>
      <ChartCard title="Supervisor information completion" showCardFooter={false}>
        {supervisorDataCompletenessPercentage.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart width={250} height={250} aria-label="Supervisor information completion">
              <Pie
                isAnimationActive={false}
                data={supervisorDataCompletenessPercentage.map((entry) => ({
                  ...entry,
                  fill:
                    entry.name === "actual"
                      ? "var(--color-shamiri-graph-blue)"
                      : "var(--color-shamiri-new-light-blue)",
                }))}
                dataKey="value"
                nameKey="name"
                startAngle={90}
                endAngle={450}
                outerRadius="82%"
                innerRadius="58%"
              >
                <Label
                  position="center"
                  className="fill-shamiri-black text-2xl font-semibold leading-8"
                >
                  {`${supervisorDataCompletenessPercentage.find((d) => d.name === "actual")?.value}%`}
                </Label>
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        ) : null}
      </ChartCard>
      <ChartCard title="Ratings" showCardFooter={false}>
        {supervisorsSessionRatings?.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              width={307}
              height={307}
              data={supervisorsSessionRatings}
              aria-label="Ratings"
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="session_type" tickFormatter={sessionLabel} />
              <YAxis allowDecimals={false} />
              <Tooltip labelFormatter={(value) => sessionLabel(String(value))} />
              <Legend />
              <Line
                dataKey="student_behaviour"
                stroke="var(--color-shamiri-graph-blue)"
                name="Student behaviour"
              />
              <Line
                dataKey="admin_support"
                stroke="var(--color-shamiri-graph-green)"
                name="Admin support"
              />
              <Line dataKey="workload" stroke="var(--color-shamiri-light-orange)" name="Workload" />
            </LineChart>
          </ResponsiveContainer>
        ) : null}
      </ChartCard>
    </div>
  );
}
