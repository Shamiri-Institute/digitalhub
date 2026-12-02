// @vitest-environment node
import { expect, it } from "vitest";
import fc from "fast-check";

import {
  compareCellValues,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  parseTableView,
  tableViewParams,
  tableViewSearch,
  type TableView,
} from "#/lib/table-view";

// fix: follow-ups from the useState audit batch (#1010), the URL page, size and sort.
export const commits = ["70b29729e3e14827d68dec3f288ae18f42e8e207"] as const;

const columnId = fc.stringMatching(/^[A-Za-z][A-Za-z0-9 .]{0,16}$/);
const pageSize = fc.constantFrom(...PAGE_SIZES);

function read(search: string) {
  const params = new URLSearchParams(search);
  return (name: string) => params.get(name);
}

it("clamps the page, accepts only offered sizes, and ignores a sort the table cannot apply", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 400 }),
      pageSize,
      fc.integer({ min: 1, max: 999 }),
      fc.string(),
      fc.uniqueArray(columnId, { minLength: 1, maxLength: 4 }),
      columnId,
      fc.constantFrom("asc", "desc", "up", ""),
      (rowCount, size, page, junkSize, columns, sortColumn, direction) => {
        const sortable = columns.includes(sortColumn);
        const search = `page=${page}&size=${size}&sort=${encodeURIComponent(`${sortColumn}.${direction}`)}`;
        const view = parseTableView(read(search), tableViewParams(), rowCount, columns);
        const lastPage = Math.max(Math.ceil(rowCount / size) - 1, 0);
        expect(view.pagination.pageSize).toBe(size);
        expect(view.pagination.pageIndex).toBe(Math.min(page - 1, lastPage));
        expect(view.sorting).toEqual(
          sortable && (direction === "asc" || direction === "desc")
            ? [{ id: sortColumn, desc: direction === "desc" }]
            : [],
        );

        const rejected = parseTableView(
          read(`page=2&size=${encodeURIComponent(junkSize)}`),
          tableViewParams(),
          rowCount,
          columns,
        );
        if (!PAGE_SIZES.some((offered) => String(offered) === junkSize)) {
          expect(rejected.pagination.pageSize).toBe(DEFAULT_PAGE_SIZE);
        }
      },
    ),
  );
});

it("round-trips a table view and leaves the rest of the query alone", () => {
  const viewArb: fc.Arbitrary<TableView> = fc
    .tuple(
      fc.uniqueArray(columnId, { minLength: 1, maxLength: 3 }),
      pageSize,
      fc.integer({ min: 0, max: 5 }),
      fc.boolean(),
      fc.boolean(),
    )
    .map(([columns, size, pageIndex, descending, sorted]) => ({
      pagination: { pageIndex, pageSize: size },
      sorting: sorted ? [{ id: columns[0] ?? "Name", desc: descending }] : [],
    }));

  fc.assert(
    fc.property(viewArb, fc.stringMatching(/^[a-z]{1,8}$/), (view, hub) => {
      const params = tableViewParams();
      const columns = view.sorting[0] ? [view.sorting[0].id, "Other"] : ["Name"];
      const rowCount = (view.pagination.pageIndex + 1) * view.pagination.pageSize;
      const search = tableViewSearch(`?hub=${hub}`, params, view);
      expect(parseTableView(read(search), params, rowCount, columns)).toEqual(view);
      expect(new URLSearchParams(search.slice(1)).get("hub")).toBe(hub);
    }),
  );
});

it("orders numbers by size, text in natural order, and empty cells last", () => {
  const finite = fc.integer({ min: -1000, max: 1000 });
  fc.assert(
    fc.property(finite, finite, (left, right) => {
      expect(compareCellValues(left, right)).toBe(left - right);
    }),
  );
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 30 }), fc.integer({ min: 0, max: 30 }), (left, right) => {
      const order = compareCellValues(`Group ${left}`, `Group ${right}`);
      expect(Math.sign(order)).toBe(Math.sign(left - right));
      expect(compareCellValues(`group ${left}`, `Group ${left}`)).toBe(0);
    }),
  );
  fc.assert(
    fc.property(finite, fc.constantFrom(null, undefined, "", Number.NaN), (value, empty) => {
      expect(compareCellValues(value, empty)).toBeLessThan(0);
      expect(compareCellValues(empty, value)).toBeGreaterThan(0);
      expect(compareCellValues(empty, empty)).toBe(0);
    }),
  );
});
