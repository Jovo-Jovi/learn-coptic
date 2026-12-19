import assert from "node:assert/strict";
import test from "node:test";
// docs/fences/T12.md requires this .ts specifier. tsconfig does not set
// allowImportingTsExtensions, so tsc reports TS5097 on the line below.
// @ts-expect-error TS5097
import nextConfig from "../next.config.ts";

const HSTS_MIN_SECONDS = 31536000;

const SHARED_DIRECTIVES: Readonly<Record<string, string>> = {
  "default-src": "'self'",
  "style-src": "'self' 'unsafe-inline'",
  "img-src": "'self' data: blob:",
  "font-src": "'self'",
  "connect-src": "'self'",
  "media-src": "'self' blob:",
  "worker-src": "'self'",
  "manifest-src": "'self'",
  "object-src": "'none'",
  "base-uri": "'self'",
  "form-action": "'self'",
  "frame-ancestors": "'none'",
};

type HeaderRow = { key: string; value: string };
type HeaderBlock = { source: string; headers: HeaderRow[] };
type HeaderConfig = {
  poweredByHeader?: boolean;
  headers?: () => Promise<HeaderBlock[]> | HeaderBlock[];
};

function assignNodeEnv(nodeEnv: string | undefined): void {
  const env = process.env as { NODE_ENV?: string };
  if (nodeEnv === undefined) delete env.NODE_ENV;
  else env.NODE_ENV = nodeEnv;
}

function directiveMap(csp: string): Map<string, string> {
  const directives = new Map<string, string>();
  for (const part of csp.split(";")) {
    const trimmed = part.trim();
    const space = trimmed.indexOf(" ");
    assert.ok(space > 0);
    const name = trimmed.slice(0, space);
    assert.equal(directives.has(name), false);
    directives.set(name, trimmed.slice(space + 1));
  }
  return directives;
}

function headerValue(block: HeaderBlock, key: string): string | undefined {
  return block.headers.find((header) => header.key === key)?.value;
}

async function catchAll(config: HeaderConfig): Promise<HeaderBlock> {
  const readHeaders = config.headers;
  assert.ok(readHeaders);
  const blocks = await readHeaders();
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert.ok(block);
  assert.equal(block.source, "/(.*)");
  return block;
}

let envChain: Promise<void> = Promise.resolve();

async function loadConfig(nodeEnv: "production" | "development"): Promise<HeaderConfig> {
  const previous = process.env.NODE_ENV;
  assignNodeEnv(nodeEnv);
  try {
    const href = new URL("../next.config.ts", import.meta.url).href;
    const loaded = (await import(`${href}?node-env=${nodeEnv}`)) as { default: HeaderConfig };
    return loaded.default;
  } finally {
    assignNodeEnv(previous);
  }
}

function configFor(nodeEnv: "production" | "development"): Promise<HeaderConfig> {
  const turn = envChain.then(() => loadConfig(nodeEnv));
  envChain = turn.then(
    () => undefined,
    () => undefined,
  );
  return turn;
}

function assertSharedDirectives(directives: Map<string, string>): void {
  for (const [name, value] of Object.entries(SHARED_DIRECTIVES)) {
    assert.equal(directives.get(name), value);
  }
}

test("every route sends Strict-Transport-Security for at least a year", async () => {
  // Break: omitting Strict-Transport-Security, a max-age under 31536000, includeSubDomains, or preload.
  const block = await catchAll(nextConfig);
  const hsts = headerValue(block, "Strict-Transport-Security");
  assert.equal(typeof hsts, "string");
  const match = /^max-age=(\d+)$/.exec(hsts ?? "");
  assert.ok(match);
  const maxAge = Number(match[1]);
  assert.equal(Number.isInteger(maxAge), true);
  assert.equal(maxAge >= HSTS_MIN_SECONDS, true);
  const production = await catchAll(await configFor("production"));
  assert.equal(headerValue(production, "Strict-Transport-Security"), hsts);
});

test("the production header list keeps every CSP directive and the existing headers", async () => {
  // Break: dropping a SECURITY_MODEL §3 directive, adding a host, or sending unsafe-eval outside development.
  const block = await catchAll(await configFor("production"));
  const csp = headerValue(block, "Content-Security-Policy");
  assert.equal(typeof csp, "string");
  const directives = directiveMap(csp ?? "");
  assert.equal(directives.size, 13);
  assertSharedDirectives(directives);
  assert.equal(directives.get("script-src"), "'self' 'unsafe-inline'");
  assert.equal(csp?.includes("http://"), false);
  assert.equal(csp?.includes("https://"), false);
  assert.equal(headerValue(block, "X-Content-Type-Options"), "nosniff");
  assert.equal(headerValue(block, "Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(headerValue(block, "X-Frame-Options"), "DENY");
  assert.equal(
    headerValue(block, "Permissions-Policy"),
    "camera=(), microphone=(), geolocation=(), clipboard-write=(self)",
  );
});

test("development adds unsafe-eval only on script-src", async () => {
  // Break: dropping unsafe-eval from the development refresh policy, or leaving it on the production policy.
  const development = await catchAll(await configFor("development"));
  const production = await catchAll(await configFor("production"));
  const devCsp = headerValue(development, "Content-Security-Policy");
  const prodCsp = headerValue(production, "Content-Security-Policy");
  assert.equal(typeof devCsp, "string");
  assert.equal(typeof prodCsp, "string");
  const devDirectives = directiveMap(devCsp ?? "");
  const prodDirectives = directiveMap(prodCsp ?? "");
  assert.equal(devDirectives.size, 13);
  assert.equal(prodDirectives.size, 13);
  assertSharedDirectives(devDirectives);
  assert.equal(devDirectives.get("script-src"), "'self' 'unsafe-inline' 'unsafe-eval'");
  assert.equal(prodDirectives.get("script-src"), "'self' 'unsafe-inline'");
});

test("poweredByHeader is the option that stops X-Powered-By", async () => {
  // Break: leaving poweredByHeader at the framework default sends X-Powered-By.
  assert.equal(nextConfig.poweredByHeader, false);
  const production = await configFor("production");
  assert.equal(production.poweredByHeader, false);
  const block = await catchAll(nextConfig);
  assert.equal(headerValue(block, "X-Powered-By"), undefined);
});
