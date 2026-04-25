# oxlint --type-check non-deterministic on `no-unnecessary-type-assertion`

Versions:
- oxlint **1.61.0** (latest)
- oxlint-tsgolint **0.22.0** (latest)
- typescript **5.9.3**
- bun 1.3.13, macOS 26 (Darwin 25.0.0)

## Bug

`oxlint --type-aware --type-check` reports `typescript-eslint(no-unnecessary-type-assertion)` against `libs/platform/infra/orm/src/schema/table.ts:84` **non-deterministically**: ~70-80% of identical runs warn, ~20-30% pass clean. Same source, same args, same machine, no edits between runs, single process.

## Repro

```sh
bun install
cd libs/platform/infra/orm
bun run repro
```

Expected: distribution of `0` and `1` warning runs out of 50, e.g.:

```
  14 0     # 14/50 runs report 0 warnings
  36 1     # 36/50 runs report 1 warning
```

(Exact ratio varies. Both outcomes are observed across many runs of the same code.)

## Why this is dangerous

CI / pre-commit pipelines configured with `oxlint --type-check --deny-warnings` will fail randomly on identical commits. Devs learn to retry until pass — masking real regressions. We hit this in our monorepo's pre-commit hook.

## What's in the warning

```
typescript-eslint(no-unnecessary-type-assertion):
This assertion is unnecessary since it does not change the type of the expression.
   ,-[src/schema/table.ts:84:5]
 81 |     // The cast IS load-bearing — make's TSelfCols is independently inferred from `this`,
 82 |     // distinct from insert's TSelfCols. Removing it is a tsc TS2322 in some shapes.
 83 |     const dataToInsert = this.make(
 84 |       data as any,
 85 |     ) as SelectableForCols<TSelfCols>
 86 |     return dataToInsert
```

The cast is load-bearing: `make<TSelf, TSelfCols extends ColumnsOnly<TSelf>>` infers `TSelfCols` from `this`, NOT from `insert`'s outer `TSelfCols`. Removing the cast yields tsc `TS2322` in the original ORM. tsgolint sometimes treats the post-cast type as identical to the pre-cast type, sometimes not.

## Suppression comments are ignored

Adding any of these above the offending line does NOT suppress:
```ts
// oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- ...
// oxlint-disable-next-line typescript-eslint/no-unnecessary-type-assertion -- ...
// oxlint-disable-next-line no-unnecessary-type-assertion -- ...
```

Likely because the diagnostic comes from tsgolint's tsc integration rather than a regular oxlint plugin path. There is no documented escape hatch.

## Reduction

This repro is reduced from a real ORM monorepo package (~30 source files, deep generic chains, cross-package types from `@w/schema`/`@w/tel`/`@w/utils`/`@w/react-query`) down to:

- 4 source files in `libs/platform/infra/orm/src/`
- ~140 lines of TypeScript total
- 0 workspace deps
- 3 npm devdeps (oxlint, oxlint-tsgolint, typescript)

The flake rate increased as we removed surrounding code (~13% in full repo → ~75% here). Removing more methods/types around the cast site eventually eliminates the warning entirely; the precise generic shape that triggers it is in this repro.

## Related closed issues

- https://github.com/oxc-project/oxc/issues/20656 — `no-unnecessary-type-assertion` false positive on generic functions with typeAware (CLOSED)
- https://github.com/oxc-project/oxc/issues/20682 — same rule, generic functions with default type parameters (CLOSED)
- https://github.com/oxc-project/oxc/issues/20043 — disable comments ignored under lint-staged with many files (OPEN)

The two CLOSED issues addressed *content* of false positives. Neither addresses (a) suppression-ignored, nor (b) non-determinism on identical input.
