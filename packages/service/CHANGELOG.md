# Changelog

## 0.11.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.11.0 - 2026-12-23

### Added

- `defineService` takes a service without `initialize` when it owns no state.

## 0.10.2 - 2026-12-22

### Changed

- `genericMethod` also accepts an overloaded function. Its type keeps every overload and what each one requires, so a definition no longer refuses it.

## 0.10.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.10.0 - 2026-12-08

### Breaking

- Removed the `ServiceRequirements` type and its module `@shivaedev/service/ServiceRequirements.ts`. Annotate an `Effect.fn` generator with `Effect.fn.Return<Success, Failure, Declared | CallerScope>`, naming the declared services directly.
- `RequirementRecord` moved from `@shivaedev/service/ServiceRequirements.ts` to `@shivaedev/service/RequirementProof.ts`. Change the import path.
- `RequirementsOf` moved from `@shivaedev/service/ServiceRequirements.ts` to `@shivaedev/service/RequirementProof.ts`. Change the import path.

## 0.9.3 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.9.2 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.9.1 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.9.0 - 2026-11-08

### Added

- Expose `requirementLayer` at `@shivaedev/service/adapters/requirementLayer.ts` for binding declared requirements in the service Layer.

## 0.8.2 - 2026-11-07

### Fixed

- Preserve schema result types and decoding service requirements through generic service methods.

## 0.8.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.8.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.7.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.7.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.6.2 - 2026-11-04

### Fixed

- Name the ordinary method and every missing service type in undeclared service requirement diagnostics, excluding declared dependencies and caller scope.

## 0.6.1 - 2026-11-02

### Fixed

- Accept native `Context.Reference` keys in `defineService` requirements without treating their `never` identifier as caller-owned `Scope.Scope`.

## 0.6.0 - 2026-10-30

### Added

- Jobs services share one scoped pg-boss client through the Effect environment. Registration, worker and producer Layers use the same connection and pool settings.
- Service definitions accept marked generic methods alongside declared dependencies. Generic signatures retain their caller requirements unchanged; initialization can capture declared dependencies as private state.

### Breaking

- Move connection, pool, client factory, cache key and stop options from each `Jobs.layer` call into one `pgBossLayer` from `@shivaedev/jobs/server/service.ts`. Supply `connectionString` as `Redacted<string>` and provide that Layer to the merged jobs services. Keep only `jobs` and `onError` in `Jobs.layer`.
- Call `jobs.health()` instead of yielding `jobs.health`. Custom jobs service implementations must expose health as a method. Admin's built-in jobs handlers call the method automatically. Jobs services passed to webhook routes and enqueue helpers must also implement the new method shape.

## 0.5.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.5.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-service` to `@shivaedev/service`. Change dependency declarations and imports from `@shivaedev/effect-service/...` to `@shivaedev/service/...`; module paths inside the package are unchanged.

## 0.4.1 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.4.0 - 2026-10-18

### Breaking

- Modules are named after their export: `define-service.ts` becomes `defineService.ts`, `generic-method.ts` becomes `genericMethod.ts`, `initializer-proof.ts` becomes `InitializerProof.ts`, `method-proof.ts` becomes `MethodProof.ts`, `requirement-proof.ts` becomes `RequirementProof.ts`, and `service-requirements.ts` becomes `ServiceRequirements.ts`.

## 0.3.0 - 2026-10-13

### Changed

- Prefix generic type parameter names in service definitions and method proofs with `T`, preserving their type relationships and runtime behavior.
- Document the service definition, private state, dependency binding and caller scope in the README, agent guidance, north star and roadmap; publish `docs/` with the README while keeping agent guidance out of the package.
- Build package JavaScript, declarations and source maps with TypeScript 7.

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`.

## 0.2.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/effect-service`: `@shivaedev/effect-service/define-service.ts` (`defineService`), `@shivaedev/effect-service/generic-method.ts` (`genericMethod`), `@shivaedev/effect-service/service-requirements.ts` (`ServiceRequirements`)

## 0.1.1 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Validate packed consumers and executable bins through the shared workspace gate.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.1.0 - 2026-09-26

### Added

- Declare service dependencies once and bind them in scoped initialization and
  ordinary Effect methods.
- Preserve typed initialization failures, method failures, caller scopes, and
  explicitly marked generic methods.
