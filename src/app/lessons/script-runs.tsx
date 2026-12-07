import { CopticPaint } from "@/components/CopticPaint";
import { copticToAthanasiusKey } from "@/lib/letters";
import { cn } from "@/lib/utils";
import { splitScriptRuns, type ScriptRun } from "./split-script-runs";

function copticIndexes(runs: readonly ScriptRun[]): number[] {
  const indexes: number[] = [];
  let count = 0;
  for (const run of runs) {
    if (run.kind === "coptic") {
      indexes.push(count);
      count += 1;
    } else {
      indexes.push(-1);
    }
  }
  return indexes;
}

/** Stored Arabic with each Coptic or Latin run in one LTR isolate. */
export function ScriptRuns({
  text,
  largeRunIndex = -1,
}: {
  text: string;
  largeRunIndex?: number;
}) {
  const runs = splitScriptRuns(text);
  const indexes = copticIndexes(runs);

  return (
    <>
      {runs.map((run, index) => {
        if (run.kind === "plain") {
          return <span key={index}>{run.value}</span>;
        }
        if (run.kind === "latin") {
          return (
            <span
              key={index}
              dir="ltr"
              translate="no"
              className="inline-block [unicode-bidi:isolate]"
            >
              {run.value}
            </span>
          );
        }
        const large = indexes[index] === largeRunIndex;
        return (
          <span
            key={index}
            dir="ltr"
            className={cn(
              "max-w-full [unicode-bidi:isolate]",
              large
                ? "block [&_.coptic-paint]:block [&_.coptic-paint]:max-w-full"
                : "inline-block align-middle [&_.coptic-paint]:max-w-full",
            )}
          >
            <CopticPaint
              unicode={run.value}
              mapped={copticToAthanasiusKey(run.value)}
              className={large ? "word-coptic text-glyph-word" : "word-coptic"}
            />
          </span>
        );
      })}
    </>
  );
}
