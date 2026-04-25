# oxlint --type-check non-deterministic on `no-unnecessary-type-assertion`

Versions:
- oxlint **1.61.0** (latest)
- oxlint-tsgolint **0.22.0** (latest)
- typescript **5.9.3**
- bun 1.3.13, macOS 26 (Darwin 25.0.0)

## Bug

`oxlint --type-aware --type-check` reports `typescript-eslint(no-unnecessary-type-assertion)` against `libs/platform/infra/orm/src/schema/table.ts:86` **non-deterministically**: ~70-80% of identical runs warn, ~20-30% pass clean. Same source, same args, same machine, no edits between runs, single process.

## Repro

```sh
bun install
cd libs/platform/infra/orm
bun run repro
```

`bun run repro` invokes `oxlint --type-aware --type-check --deny-warnings` 50 times sequentially and prints the warning-count distribution. Expected output:

```
  11 0     # 11/50 runs report 0 warnings
  39 1     # 39/50 runs report 1 warning
```

(Exact ratio varies. Both outcomes are observed across many runs of the same code.)

## Why this is dangerous

CI / pre-commit pipelines configured with `oxlint --type-check --deny-warnings` will fail randomly on identical commits. Devs learn to retry until pass — masking real regressions. We hit this in our monorepo's pre-commit hook.

## What we tried

- `--threads=1` — still flaky (not internal worker race).
- Removing `--type-check` — warning never appears (rule isn't evaluated; confirms tsgolint origin).
- 3 parallel invocations — failure rate climbs to ~30% but flake exists with single sequential calls.
- Reducing surface area increases flake rate (~13% in full repo, ~78% in this minimal repro). Removing more methods/types around the cast site eventually eliminates the warning entirely.

## What's in the warning

```
typescript-eslint(no-unnecessary-type-assertion):
This assertion is unnecessary since it does not change the type of the expression.
   ,-[src/schema/table.ts:86:5]
 84 |     const dataToInsert = this.make(
 85 |       data as any,
 86 |     ) as SelectableForCols<TSelfCols>
```

The cast is load-bearing: `make<TSelf, TSelfCols extends ColumnsOnly<TSelf>>` infers `TSelfCols` independently from `this`, distinct from `insert`'s outer `TSelfCols`. Removing the cast yields tsc `TS2322` in the original ORM. tsgolint sometimes treats the post-cast type as identical to the pre-cast type, sometimes not.

## Reduction

This repro is reduced from a real ORM monorepo package (~30 source files, deep generic chains, cross-package types from several workspace packages) down to:

- 4 source files in `libs/platform/infra/orm/src/`
- ~140 lines of TypeScript total
- 0 workspace deps
- 3 npm devdeps (oxlint, oxlint-tsgolint, typescript)

## Related closed issues

- https://github.com/oxc-project/oxc/issues/20656 — `no-unnecessary-type-assertion` false positive on generic functions with typeAware (CLOSED)
- https://github.com/oxc-project/oxc/issues/20682 — same rule, generic functions with default type parameters (CLOSED)

The closed issues addressed *content* of false positives. This issue is about *non-determinism* of the same rule on identical input — a CLOSED fix may or may not have addressed it.
