import { type AdminHub, withScheduled } from "../queries";
import { formatCount, Note, StatCell } from "#/components/common/stats";
import { SessionsStat } from "./hub-stats";

const sum = (hubs: AdminHub[], count: (hub: AdminHub) => number) =>
  hubs.reduce((total, hub) => total + count(hub), 0);

function ProjectFigure({ value }: { value: string }) {
  return (
    <p className="text-shamiri-black">
      <span className="text-lg font-semibold tabular-nums sm:text-2xl">{value}</span>
    </p>
  );
}

export default function ProjectStats({ hubs }: { hubs: AdminHub[] }) {
  const sessionsOf = (key: "held" | "unmarked" | "upcoming" | "cancelled") =>
    sum(hubs, (hub) => hub.sessions[key]);

  return (
    <section
      aria-label="Project stats"
      className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border bg-border xl:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,3fr)]"
    >
      <StatCell label="Schools" className="px-2.5 py-2.5 sm:px-4 sm:py-3">
        <ProjectFigure value={formatCount(sum(hubs, (hub) => hub.schoolsCount))} />
        <Note>in {hubs.length === 1 ? "1 hub" : `${formatCount(hubs.length)} hubs`}</Note>
      </StatCell>
      <StatCell label="Students" className="px-2.5 py-2.5 sm:px-4 sm:py-3">
        <ProjectFigure value={formatCount(sum(hubs, (hub) => hub.studentsCount))} />
        <Note>enrolled</Note>
      </StatCell>
      <StatCell label="Fellows" className="px-2.5 py-2.5 sm:px-4 sm:py-3">
        <ProjectFigure value={formatCount(sum(hubs, (hub) => hub.fellowsCount))} />
        <Note>active</Note>
      </StatCell>
      <SessionsStat
        className="col-span-3 px-2.5 py-2.5 sm:px-4 sm:py-3 xl:col-span-1"
        sessions={withScheduled({
          held: sessionsOf("held"),
          unmarked: sessionsOf("unmarked"),
          upcoming: sessionsOf("upcoming"),
          cancelled: sessionsOf("cancelled"),
        })}
      />
    </section>
  );
}
