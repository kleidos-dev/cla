// SPDX-FileCopyrightText: 2026 José M. Requena Plens
// SPDX-License-Identifier: MIT
// runChild() of support.ts, which the tests of both setup scripts start
// their children with: under a descriptor limit the child holds no more than
// it, without one it holds as many as it opens, and either way its arguments
// reach it as they were given, with no shell to read them. Run with
// `node --test scripts/test/`.
import { spawnSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { NOFILE, cleanup, runChild, scratch } from "./support.ts";

/** What each child is handed: what a shell would expand, split, chain or substitute. */
const HOSTILE = ["$(touch subst)", "`touch tick`", "a b", "x; touch semi", "'\"", "$HOME", "*", "-c"];
/** The most descriptors the probe opens: a child that reaches it had no low limit. */
const CEILING = 1000;

const dir = scratch("cla-probe-");
const PROBE = join(dir, "probe.mjs");
// Opens /dev/null until it is refused or reaches CEILING, gives them back, and prints how many it held and its arguments.
writeFileSync(
  PROBE,
  `import { closeSync, openSync } from "node:fs";
const held = [];
try {
  while (held.length < ${CEILING}) held.push(openSync("/dev/null", "r"));
} catch (e) {
  if (e.code !== "EMFILE") throw e;
}
for (const fd of held) closeSync(fd);
console.log(JSON.stringify({ open: held.length, args: process.argv.slice(2) }));
`,
);

after(() => cleanup(dir));

async function probe(descriptors?: number): Promise<{ open: number; args: string[]; work: string[] }> {
  const r = await runChild(PROBE, HOSTILE, {}, undefined, descriptors === undefined ? {} : { descriptors });
  try {
    assert.equal(r.code, 0, r.out);
    assert.equal(r.stderr, "");
    return { ...(JSON.parse(r.stdout) as { open: number; args: string[] }), work: readdirSync(r.work) };
  } finally {
    cleanup(r.work, r.tmp);
  }
}

describe("runChild", () => {
  it("under a descriptor limit the child cannot open past it, and gets its arguments as given, no shell run", async () => {
    const p = await probe(64);
    assert.ok(p.open > 0 && p.open < 64, `the child opened ${p.open} descriptors under a limit of 64`);
    assert.deepEqual(p.args, HOSTILE);
    assert.deepEqual(p.work, []);
  });

  it("without a limit the child opens as many as it asks for, with the same arguments", async () => {
    const p = await probe();
    assert.equal(p.open, CEILING);
    assert.deepEqual(p.args, HOSTILE);
    assert.deepEqual(p.work, []);
  });

  it("nofile.py refuses a limit that is not a number, and a missing command, with its usage and exit 2", () => {
    for (const args of [["many", process.execPath, PROBE], ["64"], []]) {
      const r = spawnSync("python3", ["-I", NOFILE, ...args], { encoding: "utf8" });
      assert.equal(r.status, 2, r.stderr);
      assert.equal(r.stdout, "");
      assert.equal(r.stderr, "usage: nofile.py LIMIT COMMAND [ARG...]\n");
    }
  });
});
