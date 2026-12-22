import type { ImplementerRole } from "#/db/enums";
import { ToggleGroup, ToggleGroupItem } from "#/components/ui/toggle-group";
import type { Mode } from "#/lib/schedule-view";

export function ScheduleModeToggle({
  role,
  mode,
  onModeChange,
}: {
  role: ImplementerRole;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
}) {
  return (
    <ToggleGroup
      value={mode}
      onValueChange={(nextMode) => onModeChange(nextMode as Mode)}
      className="form-toggle no-scrollbar mt-0 inline-flex max-w-full overflow-x-auto"
    >
      <ToggleGroupItem
        value="day"
        aria-label="Select day view"
        className="form-toggle-button px-2.5 sm:px-3"
      >
        Day
      </ToggleGroupItem>
      <ToggleGroupItem
        value="week"
        aria-label="Select week view"
        className="form-toggle-button px-2.5 sm:px-3"
      >
        Week
      </ToggleGroupItem>
      <ToggleGroupItem
        value="month"
        aria-label="Select month view"
        className="form-toggle-button px-2.5 sm:px-3"
      >
        Month
      </ToggleGroupItem>
      {role === "HUB_COORDINATOR" && (
        <ToggleGroupItem
          value="table"
          aria-label="Select table view"
          className="form-toggle-button px-2.5 sm:px-3"
        >
          Table
        </ToggleGroupItem>
      )}
      <ToggleGroupItem
        value="list"
        aria-label="Select list view"
        className="form-toggle-button px-2.5 sm:px-3"
      >
        List
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
