import assert from "node:assert/strict";
import test from "node:test";
import { createElement, type FunctionComponent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
// Fence requires the .tsx specifier. tsconfig does not allow that extension, and tsx still loads it.
// @ts-expect-error TS5097 — import path ends with .tsx
import { ThemeToggle as ThemeToggleUntyped } from "../src/components/ThemeToggle.tsx";

const ThemeToggle = ThemeToggleUntyped as FunctionComponent<{ mode?: "light" | "dark" }>;

/**
 * Break this catches: the visible theme word is not its own whitespace
 * token in the accessible name. الداكن and الفاتح do not count.
 */
function words(label: string): string[] {
  return label.split(/\s+/).filter((word) => word.length > 0);
}

function readButton(markup: string): { text: string; name: string } {
  const name = /aria-label="([^"]*)"/.exec(markup)?.[1] ?? "";
  const text = /<button\b[^>]*>([^<]*)<\/button>/.exec(markup)?.[1]?.trim() ?? "";
  return { text, name };
}

test("light mode shows داكن as its own word in the accessible name", () => {
  const markup = renderToStaticMarkup(createElement(ThemeToggle, { mode: "light" }));
  const button = readButton(markup);
  const tokens = words(button.name);

  assert.equal(button.text, "داكن");
  assert.equal(tokens.includes("داكن"), true);
  assert.equal(tokens.includes("الداكن"), false);
  assert.equal(tokens.includes("الفاتح"), false);
});

test("dark mode shows فاتح as its own word in the accessible name", () => {
  const markup = renderToStaticMarkup(createElement(ThemeToggle, { mode: "dark" }));
  const button = readButton(markup);
  const tokens = words(button.name);

  assert.equal(button.text, "فاتح");
  assert.equal(tokens.includes("فاتح"), true);
  assert.equal(tokens.includes("الداكن"), false);
  assert.equal(tokens.includes("الفاتح"), false);
});
