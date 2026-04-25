# oxlint --type-check: suppression comments ignored + non-determinism on real codebases

## Versions
- oxlint 1.61.0
- oxlint-tsgolint 0.21.1
- typescript 5.9.3
- macOS 26 (Darwin 25.0.0), bun 1.3.13

## Bug 1 (reproduced here): suppression comments are ignored

The `typescript-eslint(no-unnecessary-type-assertion)` rule is delivered via tsgolint when `--type-check` is enabled. None of the standard `oxlint-disable-next-line` comments suppress it.

```sh
bun install
bun run lint
```

Always exits 1 with:

```
typescript-eslint(no-unnecessary-type-assertion): This assertion is unnecessary...
   ,-[src/schema/table.ts:19:7]
16 |         // oxlint-disable-next-line no-unnecessary-type-assertion -- false positive
17 | ,->     const dataToInsert = this.make(
18 | |         data as unknown,
19 | |->     ) as SelectableForCols<TSelfCols>
```

Above the offending line, three suppression comments are present (one per attempted plugin prefix). Oxlint honors none:

```ts
// oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- false positive
// oxlint-disable-next-line typescript-eslint/no-unnecessary-type-assertion -- false positive
// oxlint-disable-next-line no-unnecessary-type-assertion -- false positive
```

(The cast itself IS unnecessary in this minimal repro per tsc — that's fine. The bug is that there is no working escape hatch for cases where it ISN'T unnecessary, which exist in larger codebases.)

## Bug 2 (NOT reproduced minimally — described): same rule is non-deterministic at scale

In a real TS monorepo (one package: ~50 .ts files, generic types nested 3-4 levels, cross-file imports going through 5+ files), the same `no-unnecessary-type-assertion` warning fires **intermittently** on identical code:

- 20 sequential `oxlint --type-aware --type-check --deny-warnings` invocations report the warning ~20-30% of the time
- 70-80% pass clean
- Same source, same args, same machine, no edits between runs
- `--threads=1` does NOT eliminate it (so not internal worker race)
- 3 parallel invocations amplify failure rate to ~30%
- Removing `--type-check` eliminates the warning entirely (rule isn't evaluated under that mode)

### Why this matters
A CI/pre-commit pipeline that runs `oxlint --type-check --deny-warnings` will fail randomly on identical commits. Devs learn to retry until it passes. Real regressions become indistinguishable from noise.

We tried but could not produce a small standalone repro for Bug 2 within reasonable time — the larger codebase has many internal package deps. We suspect it's the same root cause as Bug 1 amplified by some cache/resolution-order non-determinism in tsgolint when the type graph crosses a size threshold.

## Related

- https://github.com/oxc-project/oxc/issues/20656 (CLOSED) — `no-unnecessary-type-assertion` false positive on generic functions with typeAware
- https://github.com/oxc-project/oxc/issues/20682 (CLOSED) — same rule, generic functions with default type parameters
- https://github.com/oxc-project/oxc/issues/20043 (OPEN) — disable comments ignored under lint-staged with many files

## Run

```sh
bun install
bun run lint        # always fails — Bug 1
bun run repro       # 20 sequential invocations
```
