"use client";
import { rankItem } from "@tanstack/match-sorter-utils";
import {
  type Column,
  type ColumnDef,
  type FilterFn,
  flexRender,
  functionalUpdate,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type OnChangeFn,
  type PaginationState,
  type Row,
  type RowData,
  type RowSelectionState,
  type SortDirection,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  Settings,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  Fragment,
  type ReactNode,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "#/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Input } from "#/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table";
import {
  compareCellValues,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  parseTableView,
  rowIdsFromOwnIds,
  type TableView,
  type TableViewParams,
  tableViewParams,
  tableViewSearch,
} from "#/lib/table-view";
import { cn } from "#/lib/utils";

type ColumnPriority = "secondary" | "tablet" | "optional";

declare module "@tanstack/react-table" {
  // oxlint-disable-next-line typescript/no-unused-vars -- the augmentation must repeat ColumnMeta's type parameters
  interface ColumnMeta<TData extends RowData, TValue> {
    headerClassName?: string;
    cellClassName?: string;
    /** Counts, amounts, percentages and fractions: right-aligned in tabular figures. */
    numeric?: boolean;
    /**
     * Progressive responsive visibility (always visible at >=1024px desktop):
     * - "secondary": hidden on phones (<640px), visible sm+
     * - "tablet": hidden below md (<768px), visible md+
     * - "optional": hidden on phones & portrait tablets (<1024px), visible lg+
     */
    priority?: ColumnPriority;
  }
}

function priorityClass(priority?: ColumnPriority) {
  switch (priority) {
    case "secondary":
      return "hidden sm:table-cell";
    case "tablet":
      return "hidden md:table-cell";
    case "optional":
      return "hidden lg:table-cell";
    default:
      return null;
  }
}

// oxlint-disable-next-line typescript/no-explicit-any -- FilterFn generic requires any for universal compatibility with all table data types
const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
  const query = String(value);
  const cellValue = row.getValue<unknown>(columnId);
  if (query !== "" && (cellValue == null || cellValue === "")) {
    return false;
  }
  const itemRank = rankItem(cellValue as string, query);
  addMeta({ itemRank });
  return itemRank.passed;
};

// TanStack's "auto" sorting picks a comparison from the rows after the tenth, so in a short table
// it compares text by character code and leaves empty cells anywhere.
const defaultColumn = {
  sortingFn: <TData,>(rowA: Row<TData>, rowB: Row<TData>, columnId: string) =>
    compareCellValues(rowA.getValue(columnId), rowB.getValue(columnId)),
};

/** The columns that hold a row's controls, with the header text a screen reader reads for each. */
const actionColumnLabels = new Map([
  ["button", "Actions"],
  ["checkbox", "Select"],
  ["expand", "Details"],
]);

// Keep row actions anchored to the right edge whenever a wide table scrolls horizontally,
// casting a crisp hairline + soft shadow only while columns remain hidden to the right.
const pinnedActions =
  "sticky right-0 z-20 transition-shadow duration-150 group-data-[overflow-end=true]/table:shadow-[-1px_0_0_0_var(--color-grey-border),-10px_0_16px_-8px_rgba(15,23,42,0.18)]";

/** Marks which sides of the table's scroll box have columns out of view, for the edge cues. */
function markOverflow(wrapper: HTMLElement) {
  const table = wrapper.querySelector<HTMLElement>("[data-slot=table]");
  const scroller = table?.parentElement;
  if (!table || !scroller) return;
  const { scrollLeft, scrollWidth, clientWidth } = scroller;
  wrapper.dataset.overflowStart = String(scrollLeft > 1);
  wrapper.dataset.overflowEnd = String(scrollLeft + clientWidth < scrollWidth - 1);
}

/** Keeps the marks right as the table or its column resizes, without a render. */
function trackHorizontalOverflow(wrapper: HTMLDivElement | null) {
  if (!wrapper) return;
  const table = wrapper.querySelector("[data-slot=table]");
  const observer = new ResizeObserver(() => markOverflow(wrapper));
  observer.observe(wrapper);
  if (table) observer.observe(table);
  return () => observer.disconnect();
}

export const isActionColumn = (columnId: string) => actionColumnLabels.has(columnId);

// An action column never sorts, even when its cell reads a value.
const canSortBy = <TData,>(column: Column<TData>) =>
  column.getCanSort() && !isActionColumn(column.id);

const ariaSort = (sortDirection: SortDirection | false) =>
  sortDirection === "asc" ? "ascending" : sortDirection === "desc" ? "descending" : "none";

function SortToggle<TData>({ column, children }: { column: Column<TData>; children: ReactNode }) {
  const sortDirection = column.getIsSorted();
  const SortIcon =
    sortDirection === "asc" ? ArrowUp : sortDirection === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <Button
      type="button"
      variant="base"
      size="base"
      onClick={() => column.toggleSorting()}
      className={cn(
        "relative touch-target -mx-1 min-h-6 max-w-full gap-1 rounded-md px-1 text-left font-medium hover:bg-black/[0.04] hover:text-shamiri-black",
        // The label's right edge lines up with the numbers under it.
        column.columnDef.meta?.numeric && "flex-row-reverse text-right",
      )}
    >
      <span>{children}</span>
      <SortIcon
        className={cn("size-3.5 shrink-0", sortDirection ? "text-shamiri-new-blue" : "opacity-40")}
      />
    </Button>
  );
}

type RowSelectionProps<TData> =
  | {
      getRowId: (row: TData) => string;
      rowSelection: RowSelectionState;
      onRowSelectionChange: (rowSelection: RowSelectionState) => void;
    }
  | {
      getRowId?: (row: TData) => string;
      rowSelection?: undefined;
      onRowSelectionChange?: undefined;
    };

type DataTableProps<TData, TValue> = RowSelectionProps<TData> & {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  editColumns?: boolean;
  disableSearch?: boolean;
  disablePagination?: boolean;
  isSubComponent?: boolean;
  className?: string;
  rowSelectionDescription?: string;
  columnVisibilityState?: VisibilityState;
  enableRowSelection?: boolean | ((row: Row<TData>) => boolean) | undefined;
  renderTableActions?: ReactNode;
  title?: string;
  description?: string;
  getRowCanExpand?: (row: Row<TData>) => boolean;
  renderSubComponent?: (props: { row: Row<TData> }) => ReactNode;
  /**
   * Keeps the page, page size and sort in the URL, so a reload, back/forward or a shared link opens
   * the same view. Only for a page's main list table, with a prefix when the page has two. Search
   * text never goes in the URL: it matches students' names and clinical data.
   */
  urlState?: boolean | { prefix: string };
};

type UrlView = { params: TableViewParams; get: (name: string) => string | null };

export default function DataTable<TData, TValue>(
  props: DataTableProps<TData, TValue> & { emptyStateMessage: string },
) {
  return props.urlState ? (
    <UrlStateDataTable {...props} />
  ) : (
    <DataTableContent {...props} urlView={null} />
  );
}

// Only URL-bound tables read the search params, so the tables in dialogs don't re-render when the
// URL changes.
function UrlStateDataTable<TData, TValue>(
  props: DataTableProps<TData, TValue> & { emptyStateMessage: string },
) {
  const searchParams = useSearchParams();
  const prefix = typeof props.urlState === "object" ? props.urlState.prefix : undefined;
  return (
    <DataTableContent
      {...props}
      urlView={{ params: tableViewParams(prefix), get: (name) => searchParams.get(name) }}
    />
  );
}

function DataTableContent<TData, TValue>({
  columns,
  data,
  editColumns = true,
  disableSearch = false,
  disablePagination = false,
  isSubComponent = false,
  className,
  emptyStateMessage,
  getRowId,
  rowSelection: controlledRowSelection,
  onRowSelectionChange,
  columnVisibilityState = {},
  enableRowSelection,
  renderTableActions,
  title,
  description,
  rowSelectionDescription = "rows",
  getRowCanExpand = () => true,
  renderSubComponent,
  urlView,
}: DataTableProps<TData, TValue> & { emptyStateMessage: string; urlView: UrlView | null }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(columnVisibilityState);
  const [uncontrolledRowSelection, setUncontrolledRowSelection] = useState<RowSelectionState>({});
  const rowSelection = controlledRowSelection ?? uncontrolledRowSelection;
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [typedPageNumber, setTypedPageNumber] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const linkedSearch = urlView?.get("q") ?? "";
  const [searchValue, setSearchValue] = useState(linkedSearch);
  // Once the user edits the search, the link's `?q=` no longer describes the table; drop it.
  const forgetLinkedSearch = () => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("q")) return;
    params.delete("q");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  };

  const handleRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
    const nextRowSelection = functionalUpdate(updater, rowSelection);
    if (onRowSelectionChange) {
      onRowSelectionChange(nextRowSelection);
    } else {
      setUncontrolledRowSelection(nextRowSelection);
    }
  };

  // The data is already here, so a URL-bound table replaces the URL without asking the server for
  // the page again. The router hands the new params back through useSearchParams.
  const replaceUrlView = (params: TableViewParams, nextView: TableView) => {
    const search = tableViewSearch(window.location.search, params, nextView);
    if (search !== window.location.search) {
      window.history.replaceState(null, "", `${window.location.pathname}${search}`);
    }
  };

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    if (urlView) {
      replaceUrlView(urlView.params, {
        sorting: functionalUpdate(updater, table.getState().sorting),
        pagination: { ...table.getState().pagination, pageIndex: 0 },
      });
    } else {
      setSorting(updater);
      setPagination((current) => ({ ...current, pageIndex: 0 }));
    }
  };

  // memo: avoids scanning data to derive row IDs on every render
  const resolvedGetRowId = useMemo(() => getRowId ?? rowIdsFromOwnIds(data), [getRowId, data]);

  const table = useReactTable({
    data,
    columns,
    defaultColumn,
    getRowId: resolvedGetRowId,
    getRowCanExpand,
    getCoreRowModel: getCoreRowModel(),
    sortDescFirst: false,
    onSortingChange: handleSortingChange,
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: disablePagination ? undefined : getPaginationRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: handleRowSelectionChange,
    // A page size change arrives as TanStack's own updater, which keeps the top row in view; the
    // URL gets the page and size it returns.
    onPaginationChange: urlView
      ? (updater) =>
          replaceUrlView(urlView.params, {
            pagination: functionalUpdate(updater, table.getState().pagination),
            sorting: table.getState().sorting,
          })
      : setPagination,
    enableRowSelection,
    state: { sorting, columnVisibility, rowSelection, pagination },
    autoResetPageIndex: false,
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: fuzzyFilter,
    // ⌘K opens a person on their list with `?q=<name>`; the search starts with it.
    initialState: { globalFilter: linkedSearch },
  });
  const globalFilter = String(table.getState().globalFilter ?? "");
  const searchMissed = globalFilter !== "" && table.getCoreRowModel().rows.length > 0;

  // effect: syncs external URL `?q=` updates into the mounted TanStack Table filter
  useEffect(() => {
    if (!linkedSearch) return;
    setSearchValue(linkedSearch);
    table.setGlobalFilter(linkedSearch);
    table.firstPage();
  }, [linkedSearch, table]);

  // effect: cancels any queued requestAnimationFrame scroll measurement on unmount
  useEffect(() => {
    return () => {
      if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current);
    };
  }, []);

  const scheduleOverflowMark = (wrapper: HTMLDivElement) => {
    if (scrollFrameRef.current !== null) return;
    scrollFrameRef.current = requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      markOverflow(wrapper);
    });
  };

  const clearSearch = () => {
    setSearchValue("");
    forgetLinkedSearch();
    table.setGlobalFilter("");
    table.firstPage();
    searchInputRef.current?.focus();
  };

  const commitPageNumber = (raw: string | null) => {
    setTypedPageNumber(null);
    if (!raw) return;
    const pageNumber = Number(raw);
    if (Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= table.getPageCount()) {
      table.setPageIndex(pageNumber - 1);
    }
  };

  if (urlView) {
    // The page is clamped to the rows the data and search leave, and the sort to the columns that
    // sort, which only the built table knows, so the URL's view is applied to it here. Nothing is
    // written back: a page past the end shows the last page and stays in the URL until the next
    // page change, so the clamp cannot loop with the URL.
    const sortableColumnIds = table
      .getAllLeafColumns()
      .filter(canSortBy)
      .map((column) => column.id);
    const urlTableView = parseTableView(
      urlView.get,
      urlView.params,
      table.getRowCount(),
      sortableColumnIds,
    );
    table.setOptions((options) => ({
      ...options,
      state: { ...options.state, ...urlTableView },
    }));
  } else {
    // A refresh can leave fewer pages than the current one. Setting state during render makes React
    // render again with the last page before it paints an empty one.
    const lastPageIndex = Math.max(table.getPageCount() - 1, 0);
    if (pagination.pageIndex > lastPageIndex) {
      setPagination({ ...pagination, pageIndex: lastPageIndex });
    }
  }

  const { pageIndex } = table.getState().pagination;
  const pageCount = table.getPageCount();
  const rowCount = table.getRowCount();
  const rows = table.getRowModel().rows;
  const selectedRowCount = table.getSelectedRowModel().rows.length;
  const hasTableActions = Boolean(renderTableActions);
  const showToolbar =
    Boolean(title) || selectedRowCount > 0 || !disableSearch || hasTableActions || editColumns;
  const hasPinnedActionColumn = table
    .getVisibleLeafColumns()
    .some((column) => column.id === "button");

  return (
    <div className="no-scrollbar w-full overflow-hidden">
      {showToolbar && (
        <div
          className={cn(
            "flex p-1 md:flex-row md:justify-between",
            title
              ? "flex-col gap-2 px-0 pb-4 md:items-center md:gap-6"
              : "flex-col-reverse gap-2 md:items-end",
            isSubComponent ? "bg-background-secondary/50 p-2 shadow-inner" : "",
          )}
        >
          <div className={title ? "min-w-0 flex-1" : "shrink-0 empty:hidden"}>
            {title && (
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold tracking-tight">{title}</h3>
                {description && (
                  <p className="truncate text-sm text-muted-foreground" title={description}>
                    {description}
                  </p>
                )}
              </div>
            )}
            {selectedRowCount > 0 && (
              <div
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg bg-shamiri-new-light-blue/70 px-3 py-1.5 text-sm font-medium text-shamiri-new-blue md:w-auto",
                  title && "mt-2",
                )}
              >
                <span>
                  {selectedRowCount} {rowSelectionDescription} selected
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-shamiri-new-blue hover:bg-shamiri-new-blue/10 hover:text-shamiri-new-blue"
                  onClick={() => {
                    table.resetRowSelection();
                  }}
                >
                  Clear selection
                </Button>
              </div>
            )}
          </div>
          <div
            className={cn(
              "flex w-full items-center justify-between gap-2.5 py-2 sm:w-auto sm:flex-wrap sm:justify-end sm:gap-3 md:py-0",
              hasTableActions ? "flex-wrap" : "flex-nowrap",
              title ? "shrink-0 empty:hidden" : "empty:hidden md:ml-auto",
            )}
          >
            {!disableSearch && (
              <div
                className={cn(
                  "relative",
                  hasTableActions ? "w-full sm:w-64" : "min-w-0 flex-1 sm:w-64 sm:flex-none",
                )}
              >
                <Search
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-3 my-auto h-4 w-4 text-muted-foreground"
                  strokeWidth={1.75}
                />
                <Input
                  ref={searchInputRef}
                  value={searchValue}
                  onChange={(e) => {
                    forgetLinkedSearch();
                    const nextFilter = String(e.target.value);
                    setSearchValue(nextFilter);
                    startTransition(() => {
                      table.setGlobalFilter(nextFilter);
                      table.firstPage();
                    });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && searchValue) {
                      e.preventDefault();
                      clearSearch();
                    }
                  }}
                  placeholder="Search..."
                  aria-label={title ? `Search ${title}` : "Search table"}
                  className="w-full bg-white pl-10 pr-9"
                />
                {searchValue && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                    className="touch-target absolute inset-y-0 right-2 my-auto grid size-6 place-items-center rounded-md text-shamiri-text-grey transition-colors hover:bg-black/5 hover:text-shamiri-black"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                )}
              </div>
            )}
            {renderTableActions}
            {editColumns && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="outline"
                      aria-label="Edit columns"
                      className="flex shrink-0 gap-1.5 bg-white px-2.5 sm:px-3"
                    />
                  }
                >
                  <Settings className="h-4 w-4 text-shamiri-text-grey" />
                  <span className="hidden sm:inline">Edit columns</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align={"end"}>
                  {table
                    .getAllColumns()
                    .filter((col) => col.getCanHide())
                    .map((col) => (
                      <DropdownMenuCheckboxItem
                        key={col.id}
                        checked={col.getIsVisible()}
                        onCheckedChange={(val) => col.toggleVisibility(!!val)}
                      >
                        {typeof col.columnDef.header === "string" ? col.columnDef.header : col.id}
                      </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      )}
      <div
        className={cn(
          !isSubComponent
            ? "group/table no-scrollbar relative mt-4 overflow-hidden rounded-xl border border-grey-border bg-white"
            : "",
          title && "mt-0",
        )}
        ref={isSubComponent ? undefined : trackHorizontalOverflow}
        onScrollCapture={
          isSubComponent ? undefined : (event) => scheduleOverflowMark(event.currentTarget)
        }
      >
        {!isSubComponent ? (
          <>
            {/* Crisp inset edge cues inside the framed viewport only when columns lie off-screen. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 shadow-[inset_8px_0_8px_-8px_rgba(0,0,0,0.14)] opacity-0 transition-opacity duration-150 group-data-[overflow-start=true]/table:opacity-100"
            />
            {!hasPinnedActionColumn && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-3 shadow-[inset_-8px_0_8px_-8px_rgba(0,0,0,0.14)] opacity-0 transition-opacity duration-150 group-data-[overflow-end=true]/table:opacity-100"
              />
            )}
          </>
        ) : null}
        <Table className={cn("bg-white", className, "mt-0! rounded-none! border-0! lg:mt-0!")}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} id={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const headerContent = header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext());
                  const columnSorts = canSortBy(header.column) && !header.isPlaceholder;
                  const actionColumnLabel = actionColumnLabels.get(header.column.id);
                  return (
                    <TableHead
                      key={header.id}
                      id={header.id}
                      aria-sort={columnSorts ? ariaSort(header.column.getIsSorted()) : undefined}
                      className={cn(
                        "h-10 min-w-20 whitespace-nowrap bg-background-secondary px-2.5! py-2 text-[0.8125rem] font-medium leading-5 text-shamiri-text-grey first:pl-4!",
                        actionColumnLabel && "action-cell",
                        header.column.id === "button" && pinnedActions,
                        header.column.columnDef.meta?.numeric && "text-right",
                        priorityClass(header.column.columnDef.meta?.priority),
                        header.column.columnDef.meta?.headerClassName,
                      )}
                    >
                      {columnSorts ? (
                        <SortToggle column={header.column}>{headerContent}</SortToggle>
                      ) : (
                        headerContent
                      )}
                      {actionColumnLabel && <span className="sr-only">{actionColumnLabel}</span>}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <Fragment key={row.id}>
                <TableRow
                  id={row.id}
                  className={cn(
                    "group/row text-sm leading-5 text-shamiri-text-dark-grey hover:bg-background-secondary data-[state=Selected]:bg-shamiri-new-light-blue/70",
                    isSubComponent ? "bg-background-secondary/50" : "",
                  )}
                  data-state={row.getIsSelected() && "Selected"}
                >
                  {row.getVisibleCells().map((cell) => {
                    const cellValue = cell.getValue();
                    const cellIsAction = isActionColumn(cell.column.id);
                    return (
                      <TableCell
                        key={cell.id}
                        id={cell.id}
                        title={
                          !cellIsAction && typeof cellValue === "string" ? cellValue : undefined
                        }
                        className={cn(
                          "h-12 truncate border-t",
                          cellIsAction
                            ? "relative cursor-pointer p-0!"
                            : "max-w-[11.5rem] px-2.5! py-2 first:pl-4! sm:max-w-64",
                          cell.column.id === "button" &&
                            cn(
                              pinnedActions,
                              "bg-white group-hover/row:bg-background-secondary group-data-[state=Selected]/row:bg-shamiri-new-light-blue/70",
                            ),
                          cell.column.columnDef.meta?.numeric && "text-right tabular-nums",
                          priorityClass(cell.column.columnDef.meta?.priority),
                          cell.column.columnDef.meta?.cellClassName,
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    );
                  })}
                </TableRow>
                {row.getIsExpanded() && renderSubComponent ? (
                  <TableRow>
                    <TableCell colSpan={table.getVisibleLeafColumns().length} className="p-0">
                      {renderSubComponent({ row })}
                    </TableCell>
                  </TableRow>
                ) : null}
              </Fragment>
            ))}
          </TableBody>
        </Table>
        {rows.length === 0 && (
          <div className="border-t border-grey-border px-4 py-12">
            <div className="flex flex-col items-center gap-3 text-center">
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-xl bg-background-secondary ring-1 ring-black/5"
              >
                <Inbox className="size-5 text-shamiri-text-grey" />
              </span>
              {/* A search that matches nothing must not read as a table with no data. */}
              {searchMissed ? (
                <>
                  <p className="max-w-sm text-sm text-shamiri-text-dark-grey">
                    {/* The query stays in the search box above; a row repeating it would match it. */}
                    Nothing matches your search
                  </p>
                  <Button variant="outline" size="sm" onClick={clearSearch}>
                    Clear search
                  </Button>
                </>
              ) : (
                <p className="max-w-sm text-sm text-shamiri-text-dark-grey">
                  {emptyStateMessage || "Nothing to show yet"}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      {!disablePagination && rowCount > 0 && (
        <div
          className={cn(
            "flex gap-3 px-0.5 py-3 sm:flex-row sm:items-center sm:justify-between",
            pageCount > 1 ? "flex-col" : "flex-row items-center justify-between",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-start">
            {pageCount > 1 && (
              <nav aria-label="Pagination" className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  className="pagination"
                  aria-label="Previous page"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <ChevronLeft aria-hidden className="h-5 w-5" />
                </button>
                {table.getCanPreviousPage() && (
                  <button type="button" className="pagination" onClick={() => table.previousPage()}>
                    {pageIndex}
                  </button>
                )}
                <span className="pagination" aria-current="page">
                  {pageIndex + 1}
                </span>
                {table.getCanNextPage() && (
                  <button type="button" className="pagination" onClick={() => table.nextPage()}>
                    {pageIndex + 2}
                  </button>
                )}
                <button
                  type="button"
                  className="pagination"
                  aria-label="Next page"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  <ChevronRight aria-hidden className="h-5 w-5" />
                </button>
              </nav>
            )}
            <div className="flex w-auto items-center gap-2">
              <span className="flex items-center gap-1 text-sm text-shamiri-text-dark-grey">
                <span>Page</span>
                <strong>
                  {pageIndex + 1} of {pageCount.toLocaleString()}
                </strong>
              </span>
              <span className="sr-only" aria-live="polite">
                {globalFilter
                  ? `${rowCount} ${rowCount === 1 ? "result" : "results"} matching search`
                  : ""}
              </span>
              {pageCount > 1 && (
                <span className="hidden items-center gap-1.5 pl-2 text-sm text-shamiri-text-dark-grey sm:flex">
                  Go to page:
                  <input
                    aria-label="Page number"
                    type="number"
                    min="1"
                    max={pageCount}
                    value={typedPageNumber ?? pageIndex + 1}
                    onChange={(e) => setTypedPageNumber(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        commitPageNumber(e.currentTarget.value);
                      } else if (e.key === "Escape") {
                        setTypedPageNumber(null);
                      }
                    }}
                    onBlur={() => commitPageNumber(typedPageNumber)}
                    className="w-16 rounded-md border bg-white px-2 py-1 text-center tabular-nums"
                  />
                </span>
              )}
            </div>
          </div>
          {rowCount > Math.min(...PAGE_SIZES) && (
            <div className="flex shrink-0 sm:justify-end">
              <div className="flex w-32 items-center gap-2 sm:w-auto">
                <Select
                  value={table.getState().pagination.pageSize.toString()}
                  onValueChange={(value) => {
                    table.setPageSize(Number(value));
                  }}
                >
                  <SelectTrigger
                    aria-label="Rows per page"
                    className="h-10 bg-white text-sm sm:h-9"
                  >
                    <SelectValue placeholder="Pick rows" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map((pageSize) => (
                      <SelectItem key={pageSize} value={pageSize.toString()}>
                        Show {pageSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
