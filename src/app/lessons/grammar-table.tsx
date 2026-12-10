import type { LargeCoptic } from "./split-script-runs";
import { ScriptRuns } from "./script-runs";
import type { LessonTableView } from "./view";
import { cn } from "@/lib/utils";

function columnClass(count: number): string {
  if (count >= 5) return "lg:grid-cols-5";
  if (count === 4) return "lg:grid-cols-4";
  if (count === 3) return "lg:grid-cols-3";
  if (count === 2) return "lg:grid-cols-2";
  return "";
}

function runAt(mark: LargeCoptic | null, field: string): number {
  return mark?.field === field ? mark.run : -1;
}

/** One header above each cell. At 390 the row is a single column, so nothing scrolls sideways. */
export function GrammarTable({
  table,
  mark,
}: {
  table: LessonTableView;
  mark: LargeCoptic | null;
}) {
  return (
    <div className="card-face min-w-0 px-4 py-4">
      {table.captionAr ? (
        <p className="mb-4 text-base text-text">
          <ScriptRuns
            text={table.captionAr}
            largeRunIndex={runAt(mark, `caption:${table.id}`)}
          />
        </p>
      ) : null}
      <ul className="flex flex-col gap-4">
        {table.rows.map((row, rowIndex) => (
          <li
            key={`${table.id}-${rowIndex}`}
            className={cn(
              "min-w-0",
              rowIndex > 0 && "border-t border-hairline pt-4",
            )}
          >
            <dl
              className={cn(
                "grid grid-cols-1 gap-3",
                columnClass(table.headers.length),
              )}
            >
              {table.headers.map((header, cellIndex) => (
                <div key={`${table.id}-${rowIndex}-${cellIndex}`} className="min-w-0">
                  <dt className="text-sm text-text-dim">
                    <ScriptRuns
                      text={header}
                      largeRunIndex={runAt(mark, `header:${table.id}:${cellIndex}`)}
                    />
                  </dt>
                  <dd className="mt-1 min-w-0 text-base break-words text-text">
                    <ScriptRuns
                      text={row[cellIndex] ?? ""}
                      largeRunIndex={runAt(
                        mark,
                        `cell:${table.id}:${rowIndex}:${cellIndex}`,
                      )}
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
