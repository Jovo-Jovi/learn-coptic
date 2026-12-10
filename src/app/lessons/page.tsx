import type { Metadata } from "next";
import Link from "next/link";
import { CopticPaint } from "@/components/CopticPaint";
import { grammarLevel, grammarPointsInOrder } from "@/features/lessons";
import { copticToAthanasiusKey, easternDigits } from "@/lib/letters";
import { cn } from "@/lib/utils";
import { ScriptRuns } from "./script-runs";

const level = grammarLevel();

export const metadata: Metadata = {
  title: level.title.ar,
};

function firstExampleCoptic(): string | null {
  const first = grammarPointsInOrder()[0];
  if (!first) return null;
  for (const section of first.sections) {
    const example = section.examples[0];
    if (example) return example.coptic;
  }
  return null;
}

export default function LessonsPage() {
  const points = grammarPointsInOrder();
  const hero = firstExampleCoptic();

  return (
    <article className="w-full min-w-0 py-8">
      <h1 className="text-xl font-semibold text-balance text-text">{level.title.ar}</h1>
      {hero ? (
        <div
          dir="ltr"
          className="mt-4 max-w-full min-w-0 [unicode-bidi:isolate] [&_.coptic-paint]:block [&_.coptic-paint]:max-w-full"
        >
          <CopticPaint
            unicode={hero}
            mapped={copticToAthanasiusKey(hero)}
            className="word-coptic text-glyph-word"
          />
        </div>
      ) : null}
      <ul className="mt-8 flex flex-col gap-3">
        {points.map((point) => (
          <li key={point.id}>
            <Link
              href={`/lessons/${point.id}`}
              className={cn(
                "card-face flex min-w-0 flex-col gap-2 px-4 py-5 no-underline",
                "focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none",
              )}
            >
              <span className="text-sm text-text-dim">{easternDigits(point.order)}</span>
              <span className="text-lg font-semibold text-balance text-text">
                <ScriptRuns text={point.title.ar} />
              </span>
              <span className="text-base text-text">
                <ScriptRuns text={point.summary.ar} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/lessons/pronunciation"
        data-pronunciation-lesson=""
        className={cn(
          "card-face mt-3 flex min-h-11 w-full min-w-0 touch-manipulation flex-col justify-center px-4 py-5 no-underline",
          "focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none",
        )}
      >
        <span className="text-lg font-semibold text-balance text-text">النطق واللفظ</span>
      </Link>
    </article>
  );
}
