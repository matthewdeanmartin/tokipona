import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { type Case, compare } from "../scripts/parity.ts";

test("bug-compatible mode gives the same answers as the 2014 C# parser", () => {
  const cases = JSON.parse(readFileSync(new URL("golden/original.json", import.meta.url), "utf8")) as Case[];
  assert.ok(cases.length > 400);
  let checks = 0;
  for (const c of cases) {
    const result = compare(c);
    checks += result.checks;
    assert.deepEqual(result.differences, []);
  }
  assert.ok(checks > 3000);
});
