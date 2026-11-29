# @finders/shared

Plan definitions and the filter values (study levels, regions, countries) that the website and the API must agree on. Imported as `@finders/shared`.

TypeScript lives in `src/`. `pnpm install` runs `tsc`, which writes `dist/`. `dist/` is not committed.

The same package is in `finders-api/packages/shared`. Change both copies together. If they need independent versions later, publish this package to a private registry and depend on a version range from both repositories.
