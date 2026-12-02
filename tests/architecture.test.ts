import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import test from "node:test";

const root = process.cwd();
const sourceRoots = [join(root, "src", "lib"), join(root, "src", "data")];
const uiRoots = [join(root, "src", "components"), join(root, "src", "app")];

test("src/lib and src/data do not import the UI", () => {
  const violations: string[] = [];
  for (const file of sourceFiles(sourceRoots)) {
    for (const specifier of importSpecifiers(readFileSync(file, "utf8"))) {
      if (importsUi(file, specifier)) {
        violations.push(`${relative(root, file)} imports ${specifier}`);
      }
    }
  }
  assert.deepEqual(violations, []);
});

function sourceFiles(dirs: string[]): string[] {
  const files: string[] = [];
  for (const dir of dirs) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) files.push(...sourceFiles([full]));
      else if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
        files.push(full);
      }
    }
  }
  return files;
}

function importSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  const patterns = [
    /\bfrom\s*["']([^"']+)["']/g,
    /\bimport\s*["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
  for (const pattern of patterns) {
    for (const match of code.matchAll(pattern)) {
      const specifier = match[1];
      if (specifier) specifiers.push(specifier);
    }
  }
  return specifiers;
}

function importsUi(file: string, specifier: string): boolean {
  if (specifier.startsWith("@/components") || specifier.startsWith("@/app")) return true;
  if (!specifier.startsWith(".")) return false;
  const resolved = resolve(dirname(file), specifier);
  return uiRoots.some((uiRoot) => isInside(uiRoot, resolved));
}

function isInside(dir: string, target: string): boolean {
  const rel = relative(dir, target);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}
