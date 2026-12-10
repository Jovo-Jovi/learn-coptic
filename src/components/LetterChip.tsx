"use client";

import Link from "next/link";
import { CopticPaint } from "@/components/CopticPaint";
import { getLetterById } from "@/lib/letters";
import { cn } from "@/lib/utils";

/** Lowercase letter link. An id that is not in the committed letters renders nothing. */
export function LetterChip({ id }: { id: string }) {
  const letter = getLetterById(id);
  if (!letter) return null;

  return (
    <Link
      href={`/letter/${letter.id}`}
      data-group={letter.group}
      className={cn(
        "chip-fill inline-flex min-h-11 min-w-11 shrink-0 touch-manipulation items-center justify-center rounded-full px-2 no-underline",
        "hover:opacity-90 active:opacity-80",
        "focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none",
      )}
    >
      <CopticPaint
        unicode={letter.unicode.lower}
        mapped={letter.athanasiusKey?.lower ?? null}
        className="text-xl leading-none"
      />
      <span className="sr-only">{` ${letter.name.ar}`}</span>
    </Link>
  );
}
