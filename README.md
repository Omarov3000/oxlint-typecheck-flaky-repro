# oxlint --type-check: two bugs in `no-unnecessary-type-assertion`

## Versions
- oxlint **1.61.0**
- oxlint-tsgolint **0.21.1**
- typescript **5.9.3**
- bun **1.3.13**, macOS 26 (Darwin 25.0.0)

## Run

```sh
bun install
bun run lint     # always exits 1 (Bug 1)
bun run repro    # 20 sequential lint runs
```

---

## Bug 1: suppression comments are completely ignored — REPRODUCED HERE

`oxlint --type-aware --type-check` emits `typescript-eslint(no-unnecessary-type-assertion)` against `src/schema/table.ts:19`. We try to suppress with a comment. None of the three standard forms work:

```ts
// oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- false positive
// oxlint-disable-next-line typescript-eslint/no-unnecessary-type-assertion -- false positive
// oxlint-disable-next-line no-unnecessary-type-assertion -- false positive
const dataToInsert = this.make(
  data as unknown,
) as SelectableForCols<TSelfCols>
```

All three are present immediately above the offending line. Lint still fails. 20/20 sequential `bun run lint` invocations: every one reports `Found 1 warning`.

Hypothesis: tsgolint-emitted diagnostics use a source/identifier that the standard oxlint suppression scanner does not match. There is no documented escape hatch.

(In this simplified repro the cast really IS unnecessary in tsc's view — that's fine, the bug is about suppression. In a slightly different generic shape from the same ORM, removing the cast yields tsc error TS2322 yet lint still fires here too.)

---

## Bug 2: same rule fires non-deterministically on real codebases — DESCRIBED ONLY

We could not reduce this synthetically within reasonable time. In a real TS monorepo (`@w/orm` package, ~30 .ts files, generic depth 3-4, cross-package `@w/schema`/`@w/tel`/`@w/utils` imports) the same `no-unnecessary-type-assertion` warning fires intermittently:

- 30 sequential `bunx oxlint src --type-aware --type-check --deny-warnings` invocations: **4/30 (~13%) report 1 warning, 26/30 pass clean**.
- Same source, no edits between runs, single process (no parallelism).
- `--threads=1`: still flakes.
- Removing `--type-check`: warning never appears (confirms tsgolint origin).
- 3 parallel invocations: ~30% failure rate (parallelism amplifies but does NOT cause).

Why this is dangerous: a CI / pre-commit configured with `oxlint --type-check --deny-warnings` will fail randomly on identical commits. Devs learn to retry until pass — masking real regressions.

### What we tried

To reduce it, we built progressively larger synthetic cases:

- 3 files with the cast pattern → stable false positive (Bug 1), no flake
- 5 files including `BaseTable`/`Table` extending hierarchy → no flake
- 50, 200 generated table-definition files → no flake
- Adding workspace deps with branded generic types (`Tel`, `ObjectSchema`, `ShallowPrettify`) → no flake
- Mirroring the real `insert()` body line-for-line (security, encoding, debug params, conditional clause) → no flake

The flake only appears in the actual large codebase. We suspect a tsgolint cache or resolution-order non-determinism that needs a specific combination of:
- deeper cross-package generic chains
- some specific re-export pattern
- type-graph size beyond what we synthesized

If you'd like to attempt to reproduce against the real codebase, source is at: https://github.com/Omarov3000/easy — package `libs/platform/infra/orm`. Run from that dir:

```sh
for i in $(seq 1 30); do
  out=$(bunx oxlint src --type-aware --type-check --deny-warnings 2>&1)
  echo "$out" | grep -oE "Found [0-9]+ warning" | grep -oE "[0-9]+"
done | sort | uniq -c
```

Expected: ~4/30 report `1`, rest report `0` (or empty).

---

## Related

- https://github.com/oxc-project/oxc/issues/20656 (CLOSED) — `no-unnecessary-type-assertion` false positive on generic functions with typeAware
- https://github.com/oxc-project/oxc/issues/20682 (CLOSED) — same rule, generic functions with default type parameters
- https://github.com/oxc-project/oxc/issues/20043 (OPEN) — disable comments ignored under lint-staged with many files

The two CLOSED issues addressed *content* of false positives. Neither addresses (a) suppression-ignored, nor (b) non-determinism.
