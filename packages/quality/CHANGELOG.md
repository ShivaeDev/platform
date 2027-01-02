# Changelog

## 0.129.0 - 2027-01-02

### Quality rules

- `screens/effect-ui` refuses every `.tsx` and `.jsx` file and every import of `react` and `react-dom`.
- The rules about React code are gone: `react/jsx-conditionals`, the check of handler names, and Biome's rules for hooks and components. `tsconfig/app.json` sets no `jsx` and no types of React.

## 0.128.0 - 2027-01-02

### Added

- Effect's modules that are named like a global, such as `Array`, `Number`, `String` and `Record`, are imported under their own names, and the new rule `imports/effect-names` reports `Array as Arr`. Run `quality fix` once: it renames them back. Where a file also needs the global of that name, it writes `Array.Array`, `Number.Number` or `String.String`, which Effect exports for that.

## 0.127.1 - 2027-01-02

### Changed

- Update `@shivaedev/test-story` from 0.81.13 to 0.81.14.

## 0.127.0 - 2027-01-02

### Added

- `screens/lost-change`: on Effect UI, `() => { set({ open: true }); }` compiles and does nothing, because a handler gives back what should happen. Lint now reports a `set`, a `goTo`, an event or a message that stands alone as a statement, and shows the repair.

## 0.126.2 - 2027-01-01

### Changed

- `quality fix` looks a second time only at the files it rewrote. In an app with 2,000 files, `pnpm format` after an edit takes 24 seconds in place of 29.

## 0.126.1 - 2027-01-01

### Changed

- Update `@shivaedev/heavy-lock` from 0.14.2 to 0.14.3.
- Update `@shivaedev/skills` from 0.14.0 to 0.14.1.
- Update `@shivaedev/test-story` from 0.81.10 to 0.81.11.

## 0.126.0 - 2027-01-01

### Changed

- When `quality ci` fails, the output of the failed steps comes last, below the output of the steps that passed.
- the finding for `Date.now()` and `new Date()` also names `now`, which a view asks for in its `queries`.

### Fixed

- `boundaries/clock-in-queries` no longer stops with "Maximum call stack size exceeded" when two variables of one name keep the time in the same function.
- `boundaries/clock-in-queries` follows only the called members of a service that is written as `class Codes extends Context.Service<Codes>()("shop/Codes", { make })`, as it already did for `defineService`.

### Breaking

- `quality fix` without paths lints after it has fixed, prints what is left and exits 1 if anything is. A script that should only format calls `quality fix .`.

## 0.125.3 - 2027-01-01

### Changed

- Update `@shivaedev/test-story` from 0.81.8 to 0.81.9.

## 0.125.2 - 2027-01-01

### Fixed

- `nesting/max-depth` gives every file that draws with Effect UI its eleven tabs, also one whose functions are handed `h` or that draws with the app's own kind of part. Until now only a file that imports `effect/ui`, `page` or `part` itself had them.

## 0.125.1 - 2027-01-01

### Changed

- `boundaries/clock-in-queries` says that a function may read the clock only when it calls `isAhead` itself, and not through a helper.

## 0.125.0 - 2027-01-01

### Added

- `imports/manifest` reports a module of ours without the package that it needs from the app, such as `BarcodeScanner` without `zxing-wasm` or the phone part `haptics` without its plugin.

### Changed

- `quality ci`, which `pnpm ready` runs, starts the tests only once the lint, the types, the build and the peers pass. The tests are the slowest part, and after the repair they had to run again.
- When a test without a page reaches a component through your app, the message names the import in `test-support` to change, and no longer a file of the app.
- `files/named-after-export` no longer suggests a name that differs from a file beside it only in capitals.

### Fixed

- `quality fix` no longer changes what three `if`s in a row or inside each other do. Biome's fixes for `useElseIf` and `useCollapsedIf` wrote the middle one twice, so its block ran twice or its condition was asked twice. Both findings stay, and you join the `if`s yourself. Look through your code once for two blocks in a row with the same condition.

## 0.124.0 - 2027-01-01

### Changed

- `files/named-after-export` says the file name that passes, so a file is renamed once.
- A test without a page that reaches a component shows the files on the way, and names the last one that you can edit instead of a generated one.
- `useFormMethod` says to write `method="post"`.
- `tests/story-specs` takes `themeStory` for the story kit that it is.

### Fixed

- A file that makes an agent with `AgUiServer.agent` may call the native `toLayer` of its toolkit, as a file that asks a `LanguageModel` already may.

### Quality rules

- `boundaries/clock-in-queries` reports a query of an application that compares something with `DateTime.now`, `DateTime.isPast`, `DateTime.isFuture` or `Clock.currentTimeMillis`, also in the functions and the methods of services that it calls, because an open page then keeps an answer whose time is over. Ask `isAhead(moment)` for each row, or `AccountClock.today` for the person's day. A window that `DateTime.subtract` counts back from now, a moment that is only written down, a cache that a module keeps in memory, commands and tests are left alone.

## 0.123.0 - 2027-01-01

### Changed

- `nesting/max-depth` allows a file that draws with Effect UI up to eleven tabs, because the formatter spends two on each element. All other code stays at seven. Its finding says how to split a page.
- The finding for unsorted keys says that `quality fix` leaves them to you, because their order can matter.
- The findings for `any`, a promise nobody waits for, `try`, `fetch` and a replaced package such as `axios` say how to repair them.

### Quality rules

- `boundaries/open-routes` also reports `AgUiServer.layerHttp`, which serves an agent to everybody. Write `httpRoute` with `agentRoute(agent)`.
- `tests/checks-something` reports a test that expects nothing, or only something about a constant, so it passes whatever the code does.
- `manifests/replaced-packages` reports a library in an application whose job Platform already does, such as `zustand`, `react-hook-form`, `axios`, `zod`, `drizzle-orm`, `bullmq` or `jest`, and names what to use instead. An application that keeps one lists its `package.json` under `exceptions` with the reason.
- `boundaries/raw-sql` reports `sql.unsafe` and `sql.literal` in an application when their text isn't written out in the same file, because a person's text could become SQL there.
- `effect/failure-honesty` also reports `Effect.option`, `Effect.orElseSucceed`, `Effect.ignore` and `Effect.ignoreCause` where the database can fail, because an unreachable database then looks like an empty list. An ignore that logs is accepted. This half needs types, so a local lint leaves it to CI and `quality lint --full`.
- `boundaries/open-routes` reports `HttpRouter.add`, `HttpRouter.addAll` and `HttpRouter.use` in an application, because such a route says nowhere who may call it. Write it with `httpRoute`, and remove `redactedParams`, the session lookup and the answers to shared errors that the route had for itself. The signed calls of a service take `webhookRoute`.
- `boundaries/whose-sql` reports SQL of your own that reaches a table of somebody's rows without comparing the column that says whose. Compare it, or write `where ${anyone}` where everybody is meant.

## 0.122.6 - 2026-12-31

### Changed

- Lint a repository with thousands of ignored files faster. Ignored files that share a folder now reach Biome as one pattern, which took a lint of Platform with its 2,211 generated icons from 50 to 36 seconds.

## 0.122.5 - 2026-12-31

### Changed

- Update `@shivaedev/heavy-lock` from 0.14.1 to 0.14.2.
- Update `@shivaedev/test-story` from 0.81.1 to 0.81.2.

## 0.122.4 - 2026-12-31

### Changed

- Update `@shivaedev/test-story` from 0.81.0 to 0.81.1.

## 0.122.3 - 2026-12-31

### Changed

- The rule `effect-test-bodies` is gone. It looked only at tests written with `it.effect`, and tests are stories.

### Fixed

- `Command.Service.toLayer` of Effect UI is not taken for the handlers of a contract.

## 0.122.2 - 2026-12-31

### Changed

- A test body that is only `Effect.gen` is told to become a story with a kit, because the `it` that took a generator is gone.
- `quality ci` lints, type-checks and builds at the same time and runs the tests after that, which halves the wait before the tests in most apps. It runs the `generate` script once before them. A `typecheck` or `build` script must not need what `lint` or the other one writes.

## 0.122.1 - 2026-12-31

### Quality rules

- `effect/service-parameters` accepts a function that takes a queue.

## 0.122.0 - 2026-12-31

### Changed

- Lint prints once what several findings have in common, with the places below it: `src/AppHeader.tsx:31-35, 37` stands for six findings. An old state of an app with 909 findings took 177,000 characters and now takes 45,000.

### Breaking

- The rule `boundaries/imported-change-keys` is gone. `invalidateOnCommit` from `@shivaedev/sql` now takes only the keys of a collection, so the compiler refuses a name written as text. Remove the id where your config or baseline names it.

## 0.121.0 - 2026-12-31

### Changed

- Biome's `useSvgViewBox` is off. All 8 findings in our applications were correct drawings, such as a chart that places its marks in percent or a legend line of 26 by 8 pixels. Remove your exceptions for it.

### Fixed

- `noDeclarationsBeforeEarlyExit` accepts a value from a React hook above an early return, because a hook cannot move below it.

### Breaking

- `suppressions/no-double-cast` is now `suppressions/hidden-casts` and reports only a type taken without `as`, such as `const user: User = JSON.parse(text)` or a row type on a `sql` tag. Biome's `noUnsafeTypeAssertion` already reports every double cast. Write the new name where a baseline or an exception in `quality.config.ts` has the old one, or remove the entry if it was for a double cast.

## 0.120.1 - 2026-12-31

### Changed

- A full lint, which CI and cloud agents run, takes a fifth to a third less time. The typed half of `effect/boundary` no longer works out the types of whole stories: in tests it reads the parameters with a written type and the helpers that are called by their own name. The boundary and service parameter rules no longer read `nonEffectFolders`.
- A test without a page that reaches a `.tsx` or `.css` file fails with the file that imports it and the two ways to fix it, instead of `Unknown file extension ".tsx"`.
- A full lint takes about half the time in an app whose stories have large types. In tests, `effect/boundary` no longer works out the types of parameters.
- `suppressions/no-double-cast` leaves a plain assignment to a readonly field to TypeScript, which refuses it already. It still reports `Object.assign`, `Object.defineProperty` and `Reflect.set` on one.

## 0.120.0 - 2026-12-31

### Changed

- `quality lint` prints one or two sentences per rule. `quality lint --rule <id>` prints everything that the rule accepts, and the entry for a permanent exception. Twelve findings of ten rules take 61 % fewer characters.
- When a finding is Biome's own, the report ends with the command that repairs it.
- In `defineRule`, what follows a blank line in `description` is printed only when the rule is checked alone.

### Breaking

- In `makeRuleStory`, `refusal(rule, entries)` takes the place of `checkOutcome` and `failureMessage`. It answers with the reason why a check could not run, or `"none"`.
- `testing/assertThat.ts` is gone. Write `expect(yield* marked()).toEqual(SHOP)` instead of `yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP))`, and use the `expect` of Vitest instead of `withMatchers`.

## 0.119.0 - 2026-12-31

### Changed

- the message about handlers built with the native `toLayer` names `mcpTools`.

### Fixed

- `docs/references` accepts a link to a folder with `#readme`, which GitHub opens at the folder's README.

### Breaking

- Node now loads `*.spec.ts` and `*.heavy.spec.ts` files by itself, without Vite, so they start faster and find modules as the app does. `.dom`, `.unit` and `.slow` files still go through Vite. A test that fails with `Unknown file extension ".tsx"` imports a component: put `.dom` in its name, or load the component with `await import(...)` in the part of the story kit that opens a page.

## 0.118.1 - 2026-12-31

### Changed

- Update `@shivaedev/test-story` from 0.79.5 to 0.79.6.

## 0.118.0 - 2026-12-31

### Quality rules

- Biome is at 2.6.12, and the preset turns on eight of its new rules: `noDeclarationsBeforeEarlyExit`, `noArrayReverse`, `noDuplicateLogicalOperands`, `noMisleadingLineBreaks`, `noMismatchedAccessorTypes`, `noMismatchedArraySpreadFallback`, `usePlaywrightWebFirstAssertions` and `useSvgViewBox`. The first finds the most: move a value below the early exits that do not read it. `noArrayForEach` is gone from Biome, and `noForEach` reports the same calls.
- `useFormMethod` is on, so every `<form>` names its `method`. A form without one, submitted before its page's JavaScript has loaded, puts the values of its named fields into the address. Write `<form method="post" onSubmit={…}>`.

## 0.117.4 - 2026-12-30

### Changed

- Align published dependency requirements with the workspace.

## 0.117.3 - 2026-12-28

### Fixed

- Let `manifests/application` read a `pnpm-lock.yaml` with a key longer than 1024 characters, as a package with many peers gets.

## 0.117.2 - 2026-12-26

### Changed

- Update `@shivaedev/test-story` from 0.79.3 to 0.79.4.

## 0.117.1 - 2026-12-26

### Changed

- `tests/spec-helpers` reports a story that uses the browser's `document`. Read the page with a readout, such as `text(target)` for its words and `gone(target)` for what is not there, or name a readout or verb in the story kit.

## 0.117.0 - 2026-12-25

### Changed

- `effect/service-parameters` accepts every parameter typed as `RpcMiddleware.AnyService` or `Context.Key<any, any>`, because such a tag names no service. It now reports a service that a method of an object or a class takes because a library's interface says so; a function passed directly to a call is still accepted.
- `effect/context-capture` accepts a runtime built from `Layer.build(…)` or `Context.merge(…)` written as direct calls. Write a piped or curried form that way.
- When Biome does not settle after five rounds, `quality fix` says which Biome command names the files instead of listing the changed ranges.
- `files/named-after-export` no longer reads a name out of `export default …`, which `biome` reports anyway.
- `manifests/no-test-kits` leaves explicit subpaths to `manifests/exports-shape`, which refuses them.
- `manifests/application` asks for the exact `"@shivaedev/*"` entry in `publicHoistPattern`.
- `tests/story-engine` reports a spec that reads `SqlClient` only to call `withTransaction`. Give the kit a verb for it.

### Fixed

- `suppressions/biome-overrides` reports a nested `biome.json` without `extends`. Biome dropped every shared check for the files under it, and nothing said so.

### Breaking

- `code/unused` no longer reads the calls of esbuild, Rolldown, Bun and `child_process` to find the files they start. Name such a file in `entries` of `quality.config.ts` if no import, package script or test reaches it. A dependency that only a bundler's `external` list names needs an exception for `code/unused`.
- `files/named-after-export` accepts any name for a file in `entries`, and no longer for the files it found in those calls.
- Biome's `noDefaultExport` no longer accepts a file that a `vitest --config` or `--reporter` option names, unless it is called `*.config.ts`.
- Every `biome.json` extends `@shivaedev/quality/biome/preset.json` and nothing else; a nested one may say `"extends": "//"` instead. Quality no longer reads other presets, so `suppressions/biome-overrides` reports them. Move what a second preset set into `biome.json` itself. The finding `biome/preset` is now part of this rule.
- `quality setup` is the only command that prepares a checkout: it installs the pre-commit hook and the merge driver for `quality-baseline.jsonl`, for a repository whose config is in its root. Replace `quality hooks install` and `quality baseline install-driver` with one `quality setup`. `quality hooks status`, `quality hooks uninstall` and `--force` are gone: delete a hook that `quality setup` keeps, and run it again to replace it.
- `manifests/exports-shape` now also checks that a source condition comes first in `exports` and `imports`, and `manifests/source-first` is gone. Nothing changes unless a script runs that rule by its id.

## 0.116.0 - 2026-12-25

### Changed

- A baseline entry holds a path, a rule and a count. The `deep` share that some entries carry is ignored, and the next `quality baseline prune` that changes the file drops it. A lint on your machine takes such an entry as an upper bound; the full run in CI judges it exactly, as before.

### Breaking

- `quality baseline tighten` is gone, and so is its `--staged`. Run `quality baseline prune`, which lowers the entries of every file.

## 0.115.13 - 2026-12-25

### Changed

- `quality lint` finishes about a fifth sooner in a large repository: the Biome plugins need half the processor time, and the rules that ask the compiler for names skip files that cannot match.

### Fixed

- `effect/service-definition-assembly` says in plain words how to write a `defineService` declaration that it refuses

## 0.115.12 - 2026-12-25

### Changed

- `tests/story-engine` accepts a call to a `make`, `create` or `build` function that returns only data, such as `createInitialState()` or `makeTokenKey(word)`. One that returns anything with a method, such as an engine, a layer, an Effect or a promise, stays reported. For a component test that ignores its kit, the message now asks for a verb that renders the component, because the `.unit` file it named before refuses the DOM.
- Four Biome rules let harmless code pass. A function or callback may be empty, while an empty `catch`, `.catch(() => {})` and an empty branch stay refused. A component may take a fixed text as its `id`, such as `<Profiler id="App">`, unless a label or an `aria-` attribute in the file refers to it. A literal may be widened, as in `["--wide" as string]`. `delete record[key]` passes, because TypeScript already refuses it on a readonly record.
- `biome/lint/nursery/noUnsafeTypeAssertion` names the repair: let TypeScript check the value with an annotation, decode it, brand it or narrow it.
- `biome/plugin` asks for the name `handleX` only from a function that the component itself writes for an `onX` prop. A function from a hook, a store, an import or a prop, and one at the top level of the module, is passed under its own name: `onClick={toggle}` after `const { toggle } = useSection()`. An app can remove an arrow function or a `handleX` name that only satisfied the rule.
- `biome/lint/style/useNamingConvention` accepts a type parameter that starts with a capital letter, such as `K`, `V`, `S`, `Id` and `TItem`. One in lower case stays refused.
- `tests/story-specs`, `tests/story-engine` and `tests/follow` suggest a file name that fits one file only: `predictor.materials.test.ts` becomes `predictorMaterials.unit.spec.ts`, no longer `predictor.unit.test.ts`, which its neighbours were told to take as well.
- `tests/story-specs` tells a `.unit` test that reaches the file system to import content that ships with the app as a module, and its description says what a `.unit` test may do.
- `tests/spec-helpers` keeps a helper that only builds data out of its arguments, takes something with a getter, or finds an element of the page: `screen.getByRole("button", { name })`. A helper that assigns, counts up or deletes is refused in every spelling.
- `manifests/exports-shape` accepts the single entry `"./*": "./*"` in a private package that has no `src/` folder.
- `useBaseline` accepts CSS that a browser can skip without harm: `text-wrap: pretty`, `resize`, `overscroll-behavior` and system fonts such as `ui-monospace`.

### Fixed

- `structure/no-barrel` and the rule against type re-exports accept a name that says which import was chosen: a lookup table typed as a `Record`, a constant picked from a group (`STABLE_ACTION = ACTION_IDS.GATHER_WOOD`) and the current one of several versions (`CurrentSave = SaveV49`). Plain aliases, untyped facades and unchanged forwarding functions stay reported.
- `effect/boundary` accepts a call to a throwing helper from a `test-support/` folder, where the helper itself was already allowed to throw. A helper that throws anywhere else outside `adapters/` stays reported at every call.
- Lint accepts `Effect.forEach` inside a `pipe`. It took it for the `forEach` of an array.

## 0.115.11 - 2026-12-25

### Changed

- `nesting/max-depth` also names a constant to extract, for deeply indented data such as an expected row of a test.

### Fixed

- `tests/story-specs` accepts a `.unit` test that runs an Effect itself, such as `Effect.runSync(total(lines))`, as long as the Effect needs no service, clock, configuration or randomness.
- `tests/spec-helpers` accepts a helper that only reads state: `store.getState().orders`, `findLast`, and a call to another such helper declared above it.
- `tests/wait-on-events` accepts Vitest's fake timers in a story kit, for an engine that reads the timers of JavaScript. A spec that moves them is still refused.

## 0.115.10 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.77.1 to 0.78.0.

## 0.115.9 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.77.0 to 0.77.1.

## 0.115.8 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.76.1 to 0.77.0.

## 0.115.7 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.76.0 to 0.76.1.

## 0.115.6 - 2026-12-24

### Changed

- `effect/failure-honesty` names `Effect.validate` and `Effect.partition` for collecting failures, and `noNewArray` names `Array.from({ length })`.

### Fixed

- `effect/boundary` accepts a call to a throwing helper inside `Effect.try`, which turns the throw into a typed failure.
- `files/named-after-export` accepts a file whose folder supplies a word from the middle of the export: `top-nav/DesktopGroup.tsx` exports `DesktopNavGroup`.
- `effect/service-folders` asks for no `service.ts` in a `services/<name>` folder under `test-support/`.
- `noLabelWithoutControl` knows `Checkbox`, `Input`, `RadioGroupItem`, `Switch` and `Textarea` as controls.
- `useVarsOnTop` is off. It refused `declare global { var x }`, which can only be written with `var`, and `noVar` already refuses every other `var`.
- `code/unused` knows that the build finds `src/client/prerender.ts` by its path. Delete that file from `entries` in your `quality.config.ts`.

## 0.115.5 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.75.2 to 0.76.0.

## 0.115.4 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.75.1 to 0.75.2.

## 0.115.3 - 2026-12-24

### Fixed

- `structure/no-barrel` accepts an app's `routing` that names only imported parts, as it accepts an `AppModule`.

## 0.115.2 - 2026-12-24

### Changed

- The pre-commit hook also checks the comment rules, such as `comments/max-per-file` and `comments/no-pr-reference`, on the staged files.
- `quality lint` prints the entry for a permanent exception once below the findings of a rule, with the first file as the example, and no longer behind every finding.

## 0.115.1 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.74.9 to 0.74.10.

## 0.115.0 - 2026-12-24

### Breaking

- `effect/service-model` reports a service whose `initialize` keeps the caller (`SessionUser`, `Subject` or `Identity`), as it does for every other service. Yield the caller in the application operation and give the service the values it works with. The module `callerContextData.ts` is gone and has no replacement.

## 0.114.0 - 2026-12-24

### Added

- `quality fix src/value.ts` fixes only the files and folders you name, and the finding about an unformatted file names that command. Without a path it still fixes the whole repository.

### Changed

- `quality` reads the repository once per run and runs in one Node process. It no longer sets its own heap limit of 2 or 3 GB: Node's default limit applies, and `NODE_OPTIONS=--max-old-space-size=<megabytes>` changes it.

## 0.113.2 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.74.8 to 0.74.9.

## 0.113.1 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.74.7 to 0.74.8.

## 0.113.0 - 2026-12-24

### Added

- `code/duplicate-function` reports a function of about four lines or more that another file of the same package already holds, also when its own parameters and variables have other names. A function that uses something its own file declares is not reported, because the other file means another thing by that name. The message names the other place. Migrations keep their copies.
- `tests/wait-on-events` also reports a clock that is read outside the story, such as `clock: Effect.runSync(DateTime.now)` on a story kit, and `DateTime.nowUnsafe()`. Such a story passes or fails by the hour and the date of the run. Give the kit a fixed `DateTime`, and wrap the work of a library that reads JavaScript's `Date`, such as Better Auth, in `withControlledDate`.
- `tests/grouped-outcomes` reports a row of `outcomes` that wraps a value or a plain function in an Effect, such as `() => Effect.succeed(report)`, and names what to write instead.
- `tests/grouped-outcomes` reports an expected value that a condition chooses, in `outcomes` rows and in `expect` matchers. Write the expected value beside the input of each case.

## 0.112.3 - 2026-12-23

### Changed

- Update `@shivaedev/test-story` from 0.74.6 to 0.74.7.

## 0.112.2 - 2026-12-23

### Changed

- Update `@shivaedev/skills` from 0.11.1 to 0.12.0.

## 0.112.1 - 2026-12-23

### Changed

- the finding about SQL rows that are typed but not checked now says to read them with `readSql(Row)`.

### Fixed

- `files/named-after-export` accepts a hook's file that repeats its folder, such as `client/useClient.ts`.

## 0.112.0 - 2026-12-23

### Changed

- `quality fix` no longer applies repairs that can change what the code does, such as turning `hash | 0` into `Math.trunc(hash)` or deleting a default value. Those findings now wait for a person.
- A loop may end with an `if` that holds one or two statements. Only a longer `if` has to become an early `continue`, so `quality fix` no longer turns `if (price < best) { … }` into `if (!(price < best)) { continue; }` to save one level of nesting.

### Fixed

- `quality fix` no longer rewrites `--gap: 0px` to `--gap: 0`, which made every `calc(var(--gap) + 1rem)` invalid, so the browser dropped the whole declaration. The rule behind it, `noZeroLengthUnit`, is off: a zero with its unit is correct everywhere. Run `quality baseline prune` to drop its recorded findings.

### Breaking

- `effect/service-definition-assembly` reports `initialize: Effect.void`. Delete the line.

## 0.111.0 - 2026-12-23

### Added

- `i++` in the head of a `for` loop is allowed. The rule is there to catch a change hidden inside an expression, and the head of a loop hides nothing.

### Changed

- `tsc` keeps its last answers in `node_modules/.cache/typescript` for a project that extends `tsconfig/app.json`, so a repeated typecheck checks only what a change can affect.

## 0.110.1 - 2026-12-23

### Changed

- Update `@shivaedev/test-story` from 0.74.2 to 0.74.3.

## 0.110.0 - 2026-12-23

### Added

- A failed database read can no longer pass as a missing row, which showed a person's saved settings as never set. `effect/failure-honesty` reports `findById(…).pipe(Effect.option)`. Use `Effect.catchNoSuchElement`: it gives an `Option` too and keeps the other failures.

### Changed

- A fast lint asks the compiler about fewer names and ends sooner. Findings stay the same.
- A full lint checks its packages in two threads beside the other rules, so a large workspace waits less. Findings and their order stay the same. It needs more memory: a repository with 4200 source files in about 40 packages went from 2.6 GB to 4.4 GB. When that repository's tests run beside the lint, the two together take about 6 GB of a machine with 8 GB.

## 0.109.1 - 2026-12-23

### Changed

- Update `@shivaedev/test-story` from 0.74.0 to 0.74.1.

## 0.109.0 - 2026-12-23

### Added

- `tests/raw-servers` also reports `Effect.scoped(loopbackServer(...))` in test-support, which closes a server only to learn a free port. Something else can take that port before the test uses it. Let the server under test listen on port 0 and read its address once it listens.
- `imports/admin-paths` lets the app's `client/modules.ts` import the admin shell, so `adminApp(...)` can stand there and `client/admin/module.ts` can go.

### Changed

- `files/other-names` now checks the name an author gives a variant of `tsconfig.json` and every `*.config.*` document, asset or data file: `tsconfig.Build.json` is named `tsconfig.build.json`.
- `files/folder-names` accepts every folder directly under `src/` of an Android module, because each is a source set, and every `.lproj` folder. An Android module is recognised by its `src/main/AndroidManifest.xml`.
- `browserslist` and `@mdn/browser-compat-data` (21 MB) are no longer installed with Quality.
- The finding on a contract that groups `queries` and `commands` links the contract guide, which shows a module made of operations.
- `quality fix` adds the missing `with { type: "json" }` to an import of a JSON file. It used to report the import only.
- A Biome config that is extended from a package is found by its named entry in `exports` or by its file path. Patterns, conditions, arrays and a package's main entry are reported as a config that cannot be resolved; name the entry or the file instead.
- The Effect rules no longer look for names that only Effect 3 has, such as `catchAll`, `forkDaemon` and `Context.Tag`.
- `imports/manifest` accepts a devDependency in tests, test support, tooling and configs, wherever they stand. It no longer asks whether other code reaches the file, and it no longer reads exports that are `null`.
- A package that only holds things for tests is not test code by itself any more. Put its code in `test-support/`, or it counts as code that ships, for `imports/no-test-code` and `structure/max-lines` too.
- `imports/runtime` reads browser globals by name. It no longer reports `globalThis["document"]`, a global taken apart from `globalThis`, or a class that extends a DOM class.
- `imports/fences` refuses a package name that no workspace package has as `packages("name") is no workspace package`. Two workspace packages that share the name without their scope are both meant.
- `imports/fences` refuses `folders("packages/billing/")` with a slash at the end. Write `folders("packages/billing")`.
- `imports/fences` no longer refuses a blank name or reason, or a selector without names.
- `imports/admin-paths` counts a file as admin code when it imports a permission check of `@shivaedev` and a file of an `admin/` folder. The export name `adminRegistration` has no meaning any more.
- `imports/aliased` no longer checks `vi.unmock`, `vi.doUnmock` and `vi.importMock`, and it gives no other path for a relative import into `node_modules/`.
- `imports/cycles` reports a module that imports itself with the message of every other loop.
- A lint of a workspace with several packages keeps the library files they share from one package to the next, and no longer reads them again for each. A full run of a large workspace takes about a seventh less time.

### Fixed

- `quality fix` no longer empties a component such as `const Card = () => (…)` with its `export` below. Biome's fix put the markup on the line after `return`, so the component returned nothing. `useReactFunctionComponentDefinition` still reports it, and the author writes the function.
- `manifests/dependency-pins` says that a merged catalog, such as `<<: *shared`, needs its entries written out. It gave the advice for a loose version before.

### Breaking

- `testProjects` takes no options and starts five workers. For another number write `{ ...testProjects(), maxWorkers: 3 }`; for coverage in every run set Vitest's own `coverage` the same way. `connectionBudget: 80, connectionsPerWorker: 14` was the default, so it can go. The type `TestProjectsOptions` is gone.
- `quality fix --rule files/ascii` is gone, with the `replacement` of a `forbidden` character. The rule still reports each one. Remove `replacement`, or say in `message` what to write instead.
- The project's `generate` script runs with pnpm, whatever `packageManager` says, as `quality ci` runs the others.
- `files/named-after-export` and `files/folder-names` no longer read the options of TanStack Router's file routes from `tsr.config.json` or `vite.config.*`. An app that declares its routes in code has nothing to do. An app with file routes names them in `quality.config.ts`; the finding ends with the entry to copy:

  ```ts
  exceptions: [
  	{
  		files: ["src/routes/posts.$postId.tsx", "src/routes/(account)/index.tsx"],
  		reason: "TanStack Router reads the URL from the file name.",
  		rules: ["files/named-after-export"],
  	},
  	{
  		files: ["src/routes/(account)"],
  		reason: "TanStack Router reads the URL from the folder name.",
  		rules: ["files/folder-names"],
  	},
  ],
  ```
- Quality no longer reads `browserslist` from a `package.json` or a `.browserslistrc`. CSS in every app is checked against the shared Baseline default. An app that needs a feature outside it registers an exception for `biome/lint/suspicious/useBaseline` in `quality.config.ts`.
- TypeScript 7 has one name. A repository with a rule of its own replaces `@typescript/native/ast` with `typescript/ast` and `@typescript/native/sync` with `typescript/sync`, and declares `typescript` 7.1.2 in place of `@typescript/native`.
- `comments/max-per-file` and `comments/no-jsdoc` take no options any more. The limit is two comments for every file, and no pragma is exempt. Delete the `allow` and `max` options from `quality.config.ts`. If they allowed `@vitest-environment`, name the file `*.dom.test.ts` or `*.dom.spec.ts` and delete the comment, as `comments/no-environment-pragma` asks.
- `mayImportOnly(...).of(...)` of a fence is gone. Forbid the other modules by name: `.mayNotImport(folders("packages/billing/src").except(files("packages/billing/src/api.ts")))`.
- a rule's setting in `quality.config.ts` is only `{ options }`. Every rule always runs and always fails the check, so delete a setting that is just `"error"` and the `level` of the others.
- `baseline` and `extensions` are gone from `quality.config.ts`. The baseline is always `quality-baseline.jsonl`, and Quality reads every TypeScript and JavaScript file.
- a line of the baseline has no `reason`. Delete the field; write a permanent reason in `exceptions`.

## 0.108.0 - 2026-12-23

### Added

- `code/unused` reports an entry of a catalog in `pnpm-workspace.yaml` that no package references.
- The Biome preset turns on `useImportExtensions`, `useImportsFirst` and `noRestrictedDependencies`. A relative import names its file with the extension, imports stand above all other code, and a dependency that Node or a smaller package replaces, such as `rimraf`, is a finding that names the replacement.
- The Biome preset turns on `noConditionalExpect`, `noJasmineGlobals`, `noOuterScopeInIsolatedFunctions`, `noTailwindRawColors`, `noUnresolvedDefaultImport`, `noUselessReExportAll` and `useMathTrunc`. An `expect` that runs only under a condition is a finding, because such a test can pass without checking anything. A Tailwind class with a raw palette color is a finding; use a color token of the app's theme instead. An application with many raw colors records them with `quality baseline write` and lowers the count over time.

### Changed

- Workspace patterns and the `files` of `files/ascii` are matched by Node's `path.matchesGlob`, so extended globs, brace ranges and escapes work instead of being refused. A pattern with an unclosed `{` or `[` no longer fails; it matches nothing.
- `tsconfig/base.json` no longer repeats settings that are defaults of TypeScript 7: `strict` and its parts, `noUncheckedSideEffectImports`, `libReplacement` and `stableTypeOrdering`. The checks stay the same; a config on an older TypeScript has to set them itself.
- `tests/story-engine` runs almost four times as fast: it asks the compiler only about names that a story reads like a service, such as `yield* Orders`. A service whose name starts with a small letter is not seen as one.
- `tests/story-specs` reports the first test in a file instead of a `vi.mock` above it, and no longer reports a file only because it calls `kit.trait(...)` or `Array.from("text", callback)`. In a `.unit` file it points to the line that uses a clock or a mock instead of its import.
- `tests/story-engine` recognizes a service, `story.engine` and a constructor by the names a story writes, such as `yield* Orders`, `story.engine` and `makeOrders()`. It no longer follows them through a local alias or a destructured `engine`, and it reports `new` only for classes of engine libraries such as `new PgBoss()`. A verb that a story takes but never uses counts as used; Biome reports the unused name.
- `imports/admin-paths` lets a feature's registration name a module of its own `admin/` folder, as in `admin: [Statistics]`.

### Fixed

- `docs/references` also reports a link to a folder with a heading that the folder's `README.md` does not have, such as `https://github.com/acme/tools/tree/main/packages/lib#gone`. Link to a heading that is there.
- `tests/story-engine` no longer fails on a class whose base the compiler cannot read, and no longer takes an error class of Effect such as `new Migrator.MigrationError(...)` for a constructor.

### Breaking

- The rule `boundaries/http-status` is gone. It reported `response.status === 404` and passed the same check on a destructured `status`, so it asked for exceptions without keeping statuses out of domain code. Delete every exception and baseline entry that names it.

## 0.107.0 - 2026-12-22

### Added

- `tests/grouped-outcomes` reports a list of rows that runs through a second story or is crossed with a second list. Act once per row and check every observer in one story with `outcomes`.
- `imports/manifest` also judges npm packages. Runtime code of a published package cannot import an npm package that only its `devDependencies` name.
- `makeRuleStory` tests a custom rule with one example project: `repositoryShows` takes files whose reported lines end in `// reported`, and `marked()` returns them with the marks that the rule earned.
- `tests/story-specs` reports a `.typecheck` file that wraps its checks in `it`, `test` or `describe`. Vitest never runs these files, so the wrapper does nothing. Write the statements at the top level of the file.
- `tests/story-specs` lets a `.unit` test import the parts of `effect/http` that only describe a request or a response, such as `Headers`, `HttpServerRequest` and `UrlParams`. Modules that send, serve or store, such as `HttpClient` and `HttpRouter`, are still reported.

### Changed

- more findings name the repair. A re-exported import, an acronym in capitals, a skipped test and a CSS feature that browsers lack say what to write. The rules for Effect code, unused files, account tables, admin pages, documented paths and content names say which setting or import to use.
- the messages of `code/unused`, `effect/adapter-bridges`, `effect/adapter-imports`, `effect/boundary`, `effect/failure-honesty` and `effect/service-parameters` no longer suggest recording the finding in the baseline.
- `boundaries/auth-sql` reports triggers and other statements on Better Auth tables that it missed before.
- The story, SQL and HTTP status rules recognize code by the names that Effect, Vitest and Node give it, such as `Exit.isFailure`, `expect` and `createServer`. They no longer follow renamed imports, element access such as `error["status"]`, reversed comparisons such as `404 === error.status`, SQL that is joined from several strings, or a `node:https` server.
- `tests/wait-on-events` and `tests/adapter-only-fakes` recognize calls by the names Effect and Vitest give them, such as `Effect.sleep` and `vi.mock`. They no longer look for `vi.doMock`, `withImplementation`, `scheduler.wait`, `process.hrtime` or renamed imports of `vi`, `Effect` and `Layer`.
- `effect/service-model` reads the types that a service's initializer returns instead of every service the package can see, so it finishes in a fraction of the time.
- `quality baseline write --rule <id>` runs only the named rules.
- `effect/service-parameters` decides from the type written at the parameter instead of collecting every service that the package can reach, so it takes a few seconds in the largest repositories. It now also reports a parameter written `typeof Store.Service` where it used to miss it. It no longer reports plain data that a `Context.Reference` or a schema describes, objects of Layers, parameters without a written type, or shapes that are declared in another file than their service. Remove baseline entries that no longer match with `quality baseline tighten`.

### Fixed

- `code/unused` no longer reports a package whose command a script runs behind `heavy-lock`.
- A test configured by `testProjects()` or `appTestConfig()` now fails when an Effect error has another `message` or `cause` than expected, or when a `Redacted` holds another value. Before, `toEqual`, `toStrictEqual`, `toMatchObject` and `outcomes` found two such values equal, because Vitest compares what can be iterated by its enumerable fields, and an Effect error can be iterated. Some of your tests may turn red after this update. Each of them expected a value that your code never gave: correct the expectation, or the code when the expectation was right. An expected error without a `cause` still matches one that has a cause. A Vitest config that builds its projects without `testProjects()` gets the comparison when each project lists `fileURLToPath(import.meta.resolve("@shivaedev/quality/equalityTesters.ts"))` in its `setupFiles`.
- `quality lint` gives the same report whether or not a package is built. Biome no longer takes types from build output that git ignores, and `code/unused` no longer counts a dependency as used because a built `bin` or a built declaration file imports it. A leftover `dist` therefore no longer hides an unused dependency or makes `quality baseline prune` remove a valid entry.

### Breaking

- `imports/runtime` accepts `RouterProvider` from `@tanstack/react-router`. Remove the exceptions you made for it.
- `imports/manifest` alone reports an undeclared dependency. The preset no longer turns on Biome's `noUndeclaredDependencies`, and `code/unused` no longer reports knip's `unlisted`. Move an exception or a baseline entry for either to `imports/manifest`.
- `boundaries/imported-change-keys` reports `reactivity.invalidate(["orders"])` and the other announcements by the names of the calls, also where the dependencies are not installed. Import the owner's collection declaration and use its keys.
- `tests/wait-on-events` reports a sleep that ends in `Effect.fail` or `Effect.die`. Bound the wait with `Effect.timeout` or `Effect.timeoutOrElse` instead.
- A `test/` folder beside `src/` is no longer an accepted home for tests. Move a test beside the file it covers and a helper into `test-support/`, and declare a folder of tests that cover several packages in the `suites` option of `tests/follow` and `tests/colocated`.
- The modules of `@shivaedev/quality/testing` that only Quality's own tests used are gone: `adapters/hookPath.ts`, `adapters/hookRepository.ts`, `adapters/linkWorkspace.ts`, `adapters/qualityTree.ts`, `adapters/writePackageExports.ts`, `packageExports.ts` and `storySpecFiles.ts`. Seed files with `seedTree` or `defaultTree` from `adapters/tree.ts`, or with the traits of `makeRuleStory`.
- `findingsIn` is gone from `@shivaedev/quality/testing/scanned.ts`. Check a rule with `check` of `makeRuleStory`, or with `check` of `ruleChecks` in a kit of your own.
- `branchOff` is gone from `@shivaedev/quality/testing/adapters/git.ts`. Call `git` and `commitAll` from the same module.
- `CLI_EXIT` is gone from `@shivaedev/quality/testing/adapters/cli.ts`. The command exits with 0 when it passes, 1 when it rejects and 2 when it cannot run.
- `ownsParameters.ts` in `@shivaedev/quality/rules/effect` and the type `RuntimeDeclarationProblem` in `@shivaedev/quality/imports/runtime.ts` are gone. Nothing replaces them.

## 0.106.0 - 2026-12-22

### Added

- `quality lint --rule <id>` checks only the named rule, or rules when the option is repeated, so a repair does not wait for the whole gate.

### Changed

- `tests/named-values` reports a number only where it is written into `toBe` or `toHaveLength`. It no longer follows a constant of the spec.
- `tests/spec-helpers` knows a reader by the names of the methods that it calls, and no longer asks for their types.
- `tests/global-retries` also reports `test.retry` in a Vitest config and `--retry` in a script that runs Vitest. It reads the options where they are written and no longer follows variables.
- `files/named-after-export`, `docs/references`, `effect/service-definition-assembly` and `effect/service-folders` read modules with TypeScript 7.
- The `Compiler` service's `sourceTrees` takes files with only a `path` and a `text`, and keeps the type of the files it is given.
- `quality lint` starts Biome once for all its rules in a full run instead of twice, and needs about a third less processor time for it. The findings stay the same.
- The `ambient-runtime` Biome plugin takes about half the time. Its browser I/O bans moved to a plugin of their own, `browser-io`, with the same messages.
- When `baseline prune` cannot follow moved files, its warning names the one Git command that repairs the checkout.
- The baseline merge driver no longer deletes old `.merge_file_*` files that an interrupted merge left in the repository. Delete such files by hand.
- Quality no longer installs TypeScript 6.
- The story rules read modules with TypeScript 7 and share its trees with the other rules, which lowers the memory a lint needs.
- `react/jsx-conditionals`, `suppressions/no-double-cast`, `structure/no-barrel`, `tests/follow`, `files/folder-names`, `files/other-names`, `suppressions/biome-overrides`, `manifests/source-first` and the bundler entries of `code/unused` read syntax with TypeScript 7.
- `tests/story-specs` finds what a `.unit` test runs through the imports of each module it reaches. It no longer follows a runner that is destructured from `Effect`, named by a variable, re-exported by `export * from "effect/Effect"`, or loaded with `require` or `import()`.

### Fixed

- `tests/adapter-only-fakes` no longer takes a platform global for owned code when a script of the repository assigns one of its members, such as `Date.now = …`.
- `files/other-names` follows a package import alias that leads into another workspace package or has the longer suffix of two patterns, so it now names stylesheets it did not see before.

### Breaking

- `tests/story-setup` is gone. `tests/spec-helpers` now reports a test that writes a fixture file, and a helper is no longer reported for a name such as `makeOrder` alone. Move settings and exceptions of `tests/story-setup` in `quality.config.ts` to `tests/spec-helpers`, and run `quality baseline write --rule tests/spec-helpers` if your baseline holds entries of the old rule.
- `effect/shared-error-classes` and `operations/old-form` are gone as rules. The Biome preset reports both as `biome/plugin`: a `TaggedError` with a tag that `@shivaedev/errors/taxonomy.ts` owns, and a `contract` that lists queries or commands. An app with baseline entries for the old ids runs `quality baseline write --rule biome/plugin` to record what is left, then `quality baseline prune` to drop the old entries.
- The plugin sees a contract called by name with a literal name and a list written as `queries:` or `commands:`, and a tag passed to a `TaggedError` constructor. It no longer sees a call through a namespace import, a class that sets `_tag` itself, or a subclass of a shared error.
- `@shivaedev/quality/sharedErrorCatalog.ts` is gone, and Quality no longer installs `@shivaedev/errors`.
- Biome's `noDoneCallback` is off, because Vitest passes no done callback and TypeScript rejects a call of one. Remove a suppression or exception that names it.
- `noDefaultExport` reports a default export typed as another tool's `Plugin`. A repository with such a file excepts it in `quality.config.ts`.
- In a linked worktree, a pre-commit hook that another hook manager writes has to start Quality at the top of the repository. Quality no longer looks for the top itself when such a hook starts it in a package folder or with a separate git directory. The hook that `quality hooks install` writes needs no change.
- `quality baseline prune` no longer accepts `--against`. It follows moved files from the merge base with `origin/HEAD`, or with `origin/main` where the clone has no `origin/HEAD`. If your default branch has another name, run `git remote set-head origin --auto` once in the checkout and delete the option.
- `typeScript` is no longer an input of a custom rule. Yield `Compiler` from `@shivaedev/quality/compiler/service.ts` and call `packageProgram(root, directory, files)` for types or `sourceTrees(files)` for syntax. Declare `"@typescript/native": "npm:typescript@<version>"` in your repository, with the version that Quality depends on, for node guards (`@typescript/native/ast`) and flags (`@typescript/native/sync`).
- `TypeScriptProgram` of `rule.ts` is gone. Use `PackageProgram` from `@shivaedev/quality/compiler/packageProgram.ts`.
- `typeScriptProgram.ts` (`typeScriptProgram`, `sourcesProgram`) is gone. Use `packageProgram` of `Compiler`.
- `imports/projects.ts` (`projectsFor`) is gone. Use `resolveModules` of `Compiler`.
- `declaration-files/*` (`DeclarationFiles`) is gone. `Compiler` keeps installed declarations itself, so remove the Layer.
- `rules/parse.ts` (`parse`, `parses`, `withSharedTrees`) is gone. Use `sourceTrees` of `Compiler`, which leaves out files that TypeScript cannot parse and shares each tree.
- `compiler/layers.ts` (`compilerLayers`) is gone. Use `Compiler.layer`.
- `tests/queue-readouts` is gone. Remove its id from the rule settings and exceptions in `quality.config.ts`.
- `needs` of a local rule no longer accepts `"story-program"`, because nothing outside the built-in rules could read that program. Remove it.

## 0.105.0 - 2026-12-22

### Changed

- `imports/runtime` takes the names of browser globals from TypeScript's DOM library and leaves out every name that Node also has. Shared code may now use `CloseEvent` and `ErrorEvent`, and `CSS` counts as a browser global.

### Fixed

- An image that a package alias imports with a query, such as `#app/logo.svg?react`, leads to that image in the import graph, not to a file that does not exist.

### Breaking

- The import rules read modules and resolve imports with TypeScript 7. The `ImportCompiler` service, `ImportAnalysisFailure` and `readTrees` are gone. A custom rule yields `importGraph(inputs)` from `@shivaedev/quality/imports/graph.ts` for the graph, and `sourceTrees(files)` of the `Compiler` service for the trees. The graph has no `unresolved` list and its edges no `missing` flag: an import of a file that does not exist has no edge, and the type checker reports it.
- An import resolves as the nearest `tsconfig.json` says. Quality no longer looks for a referenced project that includes the file, so give a folder that needs other path aliases or conditions its own `tsconfig.json`.
- A `require` call in a TypeScript file, an `@import` in a JSDoc comment and a `/// <reference>` no longer count as imports. Write an `import`.
- `code/unused` accepts a module that a script declares with `declare module` in every workspace, not only in the project that includes the script.

## 0.104.0 - 2026-12-22

### Changed

- A full lint is faster, because its type-checking rules read one TypeScript 7 program per package instead of a TypeScript 6 and a TypeScript 7 one. `effect/boundary`, `effect/context-capture`, `effect/service-model`, `effect/failure-honesty`, `effect/unsafe-calls`, `effect/service-ids`, `boundaries/imported-change-keys` and the typed half of `suppressions/no-double-cast` moved. A lint without `--full` gains too.

### Fixed

- `boundaries/auth-sql` also reports a read of an auth table after `trim(…)`, `extract(…)`, `substring(…)` or `overlay(…)`, as in `SELECT trim(name) FROM "user"`. It took that table for a part of the function call.
- `quality baseline tighten` and `prune` and the merge driver no longer drop or lower an entry whose findings only changed from a rule's deep half to its fast half, or the other way, as they do when a new Quality finds them without types. Only the entry's total goes down, which is what CI judges.
- `quality baseline tighten` and `prune` also name a file whose deep half reports more than its entry allows when they have nothing to lower; they said only that the baseline is current.
- `effect/boundary` reports a Promise from a Node module, such as `rm` from `node:fs/promises`, in every package whose `tsconfig.json` names Node in `types`. It used to miss the call in a package where no other file loaded Node's types.
- `effect/boundary` reports a callback parameter that returns a Promise when its type comes through a function of an installed package, such as a callback passed to a function made with `Effect.fnUntraced`. Record findings you keep with `quality baseline write --rule effect/boundary`.

### Breaking

- `react/jsx-conditionals` reports a ternary, `&&`, `||` or `??` that has JSX as one of its results wherever it stands, no longer only in a JSX child: `const alert = failed && <Alert />`, `return ready ? <Page /> : null` and a chart formatter's `value ? <b>{value}</b> : null` are findings now, and so is JSX assigned to an existing variable. Extract a component that receives the data, decides with an `if` and an early return, and returns `null` when there is nothing to show.
- `quality fix --rule react/jsx-conditionals` is gone; repair the findings by hand. `quality fix --rule files/ascii` stays.

## 0.103.1 - 2026-12-22

### Changed

- A commit waits a fraction of the time for the pre-commit hook. The hook leaves the Biome rules that need its project scanner, such as `noFloatingPromises`, to a full lint, as `quality lint` without `--full` already does, and no longer starts Node twice.
- Commands that read no rules (`ci`, `hooks status`, `baseline merge` and `--help`) start without loading them, and every command keeps its compiled code between runs.
- `tests/queue-readouts` reports only the `jobs` readout of a jobs test controller, because `snapshot` is gone.
- `tests/grouped-outcomes` names the plain value in its advice.

## 0.103.0 - 2026-12-22

### Changed

- The `ambient-runtime` Biome plugin needs about a quarter of the CPU time it needed. It used to be most of what a Biome lint costs.
- `effect/service-parameters`, the `comments/*` rules, `suppressions/no-inline` and `boundaries/http-status` now read your code through TypeScript 7. They report the same findings as before. Quality now installs `typescript` 7.1.2 beside the TypeScript 6 API that its other rules still use.
- `suppressions/no-double-cast` names the honest repair: `Predicate.hasProperty`, or the field in its Schema. `comments/max-per-file` asks for the comment that explains least to go, instead of joining two.
- `code/unused` and `files/named-after-export` check `.railway/postgres-schedules.ts` like any other module, because `@shivaedev/deploy` no longer loads it. Delete the file.

### Fixed

- The `ambient-runtime` Biome plugin reports `process?.env` like `process.env`.
- The Biome plugins for schema names, service Layers and test bodies compare whole names. A schema built with `Schema.NullishOr` or `Schema.DateFromMillis` now needs a PascalCase name too, and a Layer called `LiveReload` or a function called `latest` is no longer reported.

### Breaking

- Fifteen rules are gone. Run `quality baseline prune` to drop their baseline entries, and delete their names from `exceptions` and `rules` in `quality.config.ts`: an exception that names one fails as a stale entry, and a `rules` setting that names one stops the run.
  - Nothing replaces `tests/no-limit-imports`, `effect/inline-platform-provide` and `tests/positive-refusals`, which found nothing.
  - TypeScript reports what `imports/resolvable` reported. `suppressions/no-ignore-deprecations` goes because TypeScript 7 ignores the option.
  - The Biome preset reports what `react/nested-components`, `effect/process-starts`, `effect/rpc-boundary`, `tests/no-expect-in-support`, `effect/rpc-handlers`, `effect/tool-handlers`, `effect/host-cors`, `boundaries/node-env`, `boundaries/public-url` and `tests/database-url` reported. Record debt you keep with `quality baseline write` under the new names: `--rule biome/lint/correctness/noComponentHookFactories`, `--rule biome/lint/style/noRestrictedImports` for the two import rules and `--rule biome/plugin` for the last seven. A permanent exception to an import rule names `biome/lint/style/noRestrictedImports`; the plugin takes none.
- The Biome preset also reports a type-only import of `ChildProcess` or `node:child_process`, and a component or hook that a factory returns directly. It no longer sees a renamed import, a constant that holds a variable's name, or a kit that serves its handlers through the native `toLayer`.
- `suppressions/biome-overrides` reports a `noRestrictedImports` setting in an application's own Biome config, also at level `error`, because its list replaces the preset's. Declare the import border as a fence instead.

## 0.102.0 - 2026-12-22

### Added

- The Biome preset turns on Biome 2.6.10's and 2.6.11's new nursery rules that fit an Effect codebase: `noAmd`, `noBreakInNestedLoop`, `noCollectionBracketAccess`, `noDuplicateExports`, `noDuplicateIfBranches`, `noMutableExports`, `noNegatedComparison`, `noTailwindLegacyImportant`, `noUnknownAtRuleDescriptor`, `noUnsafeMemberAccess`, `useConsistentBooleanProps`, `useConsistentDefaultExportStyle`, `useConsistentExistenceIndexCheck`, `useConsistentGenericConstructors`, `useElseIf`, `useNegativeIndex`, `usePackageJsonValidOs`, `usePromiseParamNames`, `useRegexIgnoreCase`, `useSetHas` and `useSetMethods`. Run `pnpm format` to apply the fixes Biome offers, then fix the rest by hand. `noUnsafeMemberAccess` reports most often: give the result of `JSON.parse` a type before reading from it, or decode it with a Schema. `useConsistentBooleanProps` asks for the shorthand, `<Field disabled />`.

### Changed

- A lint remembers the nearest `tsconfig.json` of each folder instead of looking for it again at every import, and a full lint computes the syntax half of `effect/boundary` once instead of twice, with the same findings.
- Quality runs Biome 2.6.11. Its formatter puts a union type on one line when it fits, and `useRegexpExec` now also reports `text.match(new RegExp(...))`. Run `pnpm format`.
- A fast `quality lint` now also checks the order and conflicts of Tailwind classes. Biome no longer needs its slow project scan for these rules.

## 0.101.0 - 2026-12-22

### Added

- `code/unused` counts a file as used when it starts itself with a top-level `runMain`, a top-level `defineScript(...)` or an `import.meta.main` guard, so a new script needs no line in `entries`. `effect/boundary` accepts a script that starts through `defineScript` as an entry module, by the same definition.

## 0.100.13 - 2026-12-21

### Changed

- `quality ci` runs every step after one fails, then lists the failed steps with their exit codes and exits 1, so one run shows everything to fix. It stopped at the first failure before.

## 0.100.12 - 2026-12-21

### Changed

- Update `@shivaedev/test-story` from 0.69.2 to 0.69.3.

## 0.100.11 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/test-story` from 0.69.1 to 0.69.2.

## 0.100.10 - 2026-12-15

### Changed

- Update `@shivaedev/skills` from 0.10.3 to 0.10.4.
- Update `@shivaedev/test-story` from 0.69.0 to 0.69.1.

## 0.100.9 - 2026-12-15

### Changed

- Update `@shivaedev/test-story` from 0.68.1 to 0.69.0.

## 0.100.8 - 2026-12-15

### Changed

- Update `@shivaedev/test-story` from 0.68.0 to 0.68.1.

## 0.100.7 - 2026-12-14

### Fixed

- `code/unused` accepts the packages that `@shivaedev/native` asks an application to list, the plugins of the parts it imports, and a Capacitor plugin with native code alone. It reports a Capacitor plugin that nothing needs also when the Android and iOS projects have been generated.

## 0.100.6 - 2026-12-14

### Changed

- Update `@shivaedev/test-story` from 0.67.3 to 0.68.0.

## 0.100.5 - 2026-12-14

### Changed

- Update `@shivaedev/test-story` from 0.67.2 to 0.67.3.

## 0.100.4 - 2026-12-14

### Changed

- Update `@shivaedev/test-story` from 0.67.1 to 0.67.2.

## 0.100.3 - 2026-12-13

### Changed

- The preset turns Biome's `noUndeclaredCustomProperties` off. Its run time multiplies with every layer of components that import a stylesheet, so one `var()` can add minutes to a full run ([biomejs/biome#13721](https://github.com/biomejs/biome/issues/13721)). Prune the rule's entries from your baseline.

## 0.100.2 - 2026-12-10

### Changed

- Update `@shivaedev/test-story` from 0.66.0 to 0.67.0.

## 0.100.1 - 2026-12-10

### Changed

- Update `@shivaedev/test-story` from 0.65.0 to 0.66.0.

## 0.100.0 - 2026-12-10

### Breaking

- `imports/admin-paths` no longer treats the file that calls `adminApp` as composition. That file is admin code: keep it under `admin/` and name it `module`, as the starter's `src/client/admin/module.ts`, so a `modules` file may compose it and member code that imports it is reported. To migrate, move `src/client/adminArea.ts` to `src/client/admin/module.ts` and update its import in `src/client/modules.ts`; an area left outside `admin/` reports its admin shell as reached by member code.

## 0.99.0 - 2026-12-10

### Breaking

- `imports/admin-paths` recognizes the admin area by its `adminApp` call instead of an `admin/area` file name. The file that calls `adminApp` may import admin files such as the admin shell, and member code such as the app's navigation may import that file to read `adminArea.useNavigation()`; a composition file no longer reaches an admin file named `area`. To migrate, move the area out of `admin/` as the starter moved `src/client/admin/area.ts` to `src/client/adminArea.ts`, and import it from `#client/adminArea.ts` in `src/client/modules.ts` and wherever the app links into the admin area.

## 0.98.0 - 2026-12-10

### Changed

- `imports/admin-paths` treats `adminApp`, `adminScreen` and `serveAdminPage` as admin factories in place of `registerAdmin`, and lets a `registration`, `module` or `modules` file import admin screen files (`*Screen`, `screens`) and the admin `area`.

### Breaking

- `quality hooks pre-commit` runs only Biome's lint and format checks on the staged content of the staged files, everywhere, including a Claude Code cloud session, so a commit takes seconds. It no longer runs `quality lint`, the staged baseline count check or the `typecheck` and `quality:commit` scripts. Remove `preCommit` from `quality.config.ts`, which now rejects the key, and remove a `quality:commit` script that only the hook ran. Run `quality ci` or the repository's `ready` script before a pull request, and let CI run it on every change. `quality lint` notes a baseline count that allows more than its file has instead of the hook refusing it; lower it with `quality baseline tighten --staged` in the commit that fixes the debt.

## 0.97.0 - 2026-12-09

### Breaking

- `code/unused` no longer treats every file in `src/test-support/` as an entry point, so a kit file, verb or export that no test, config or declared entry reaches is reported like other dead code. To migrate, delete the dead kit code. Declare a kit script that is only spawned by path in `quality.config.ts` `entries`, or record existing debt with `quality baseline write --rule code/unused`.

## 0.96.0 - 2026-12-09

### Changed

- Quality runs knip 6.50.0.
- `effect/failure-honesty` points a reconnect loop that must not stop at `backoff` from `@shivaedev/errors/backoff.ts` instead of `Schedule.spaced(...)`.

### Breaking

- `testProjects()` now sets `isolate: false`, so the test files a forked worker runs share one module graph instead of re-evaluating every import per file. To migrate, keep module-level state and Vitest hooks out of kits and the modules they load, and move them into the kit's `create` or the story's scope. A module evaluates once per worker, so a hook or `vi.mock` it registers reaches only the first test file that loads it, and a test that passed only because each file started from fresh modules now sees what an earlier file on its worker left behind.

## 0.95.1 - 2026-12-08

### Changed

- Update `@shivaedev/skills` from 0.10.1 to 0.10.2.
- Update `@shivaedev/test-story` from 0.61.0 to 0.62.0.

## 0.95.0 - 2026-12-08

### Added

- `boundaries/public-url` reports any other module that reads `PUBLIC_URL` through `Config` or `process.env`.

### Fixed

- `quality ci --coverage` names each test's file in `coverage/junit.xml`, so a failed test's report shows where it lives.

### Breaking

- `effect/rpc-boundary` now reports any import or re-export of `@shivaedev/errors/rpcBoundary.ts`, the removed `@shivaedev/errors/boundary.ts` and `@shivaedev/errors/rpcBoundaryHandlers.ts` and `@shivaedev/server/hostBoundary.ts` outside the `@shivaedev/server` and `@shivaedev/mcp` packages that own it, test-support kits included; a kit serves its handlers through the server's `servedHandlers` as an application does. Migrate by removing the wrapping as the `@shivaedev/errors` entry describes.
- the new `effect/rpc-handlers` rule reports the native `toLayer` of an RPC group the application host serves, named as `group` beside `handlers` in an `appHost` module, a `servedHandlers` registration or a defined module, and points to the server's `rpcHandlers`. A group served by a native `RpcServer` or a client fake without the host keeps `toLayer`. Migrate each reported `group.toLayer(handlers)` to `rpcHandlers(group, handlers)` from `@shivaedev/server/rpcHandlers.ts`; the Work Fleet, Work Board and Meander handlers named above move with their wrapping.

## 0.94.0 - 2026-12-08

### Changed

- `tests/wait-on-events` no longer reports calls to `eventually` from `@shivaedev/test/eventually.ts`, because that module is removed. Its message now lists "polling with repeated reads or waitFor" in place of "polling with eventually or waitFor". A local helper named `eventually` is still judged by its body.

### Breaking

- `effect/process-starts` checks `test-support/` kits too, so a kit that imports `node:child_process` or `ChildProcess` from `effect/process` as a value is reported. Migrate the kit to `runCommand` or `commandOutput` from `@shivaedev/command/runCommand.ts` for a command that runs to completion, and to `startCommand` for a server, worker or other child the kit signals or reads while it runs.
- `boundaries/node-env` no longer takes an `owners` option and reports a `NODE_ENV` read in every file. List the module that reads it in `exceptions` with its reason and `rules: ["boundaries/node-env"]`.
- `boundaries/http-status` no longer takes an `edge` option. List each HTTP adapter that branches on a status in `exceptions` with its reason and `rules: ["boundaries/http-status"]`. Exceptions name files, so a glob becomes the files the rule reports.
- `boundaries/auth-sql` no longer takes an `owners` option. It recognizes the auth migrations Identity generates by their `do $auth_migration$` block in a numbered migration file under `src/server/migrations`, keeps the tables they create private and never reports their SQL. Drop those files from the config. List any other file that manages auth storage, such as a hand-written role migration, in `exceptions` with `rules: ["boundaries/auth-sql"]`.
- `files/named-after-export`, `files/other-names` and `files/folder-names` no longer take a `toolOwned` option. List a file whose name a tool fixes in `exceptions` for the rule that reports it.

## 0.93.0 - 2026-12-08

### Added

- `effect/tool-handlers` reports the native `toLayer` of a toolkit served with `McpServer.toolkit` and points to `toolHandlers` from `@shivaedev/mcp/toolHandlers.ts`; a toolkit handed to `LanguageModel` keeps its `toLayer`.

### Changed

- `effect/process-starts` tells a long-lived child, such as a server or a supervised worker, to run through `startCommand` and read its line streams, instead of taking a config exception.

### Breaking

- `quality exceptions migrate` is gone, and a config with a `registry` key fails as invalid. Exceptions live only in `quality.config.ts`'s `exceptions`. A repository that still has a legacy registry runs `quality exceptions migrate` with `@shivaedev/quality` 0.90 first, then removes `registry` from its config.
- `quality baseline migrate` and its `--from` option are gone, and lint no longer looks for `quality/baseline.json` or `quality/baseline.jsonl`. A repository with a baseline in either earlier form runs `quality baseline migrate` with `@shivaedev/quality` 0.90 first.
- the modules behind those migrations are gone from the package exports: `exceptions/migrateConfig.ts`, `exceptions/migrateBiome.ts`, `exceptions/MigrationFailure.ts`, `baseline/legacy.ts`, `cli/migrateBaseline.ts` and `cli/migrateExceptions.ts`, and `ResolvedConfig` from `config/load.ts` has no `registry` field. `ResolvedConfig` also drops `biomeDeclarations`, which carried the `suppressions/biome-overrides` declarations below. Code that imported them runs its migration with `@shivaedev/quality` 0.90 and drops the imports.
- `suppressions/biome-overrides` takes no options, so a config that sets its `declared` option fails as invalid with "this rule takes no options". Move each declared weakening into `quality.config.ts`: delete it from the Biome config and add an exception `{ files, reason, rules: ["biome/<rule>"] }`, such as `rules: ["biome/lint/correctness/noEmptyPattern"]`, to `exceptions`.
- `ReportContext` from `report/render.ts` names the exceptions label `exceptions` instead of `registry`. Code that builds a report context renames the field.

## 0.92.0 - 2026-12-08

### Breaking

- the git, fixture and executable helpers under `testing/adapters/` are now Effects that run their child through `@shivaedev/command` and require `ChildProcessSpawner`: `git`, `commitAll`, `mergeBranch` and `branchOff` from `git.ts`, `formatTree` and `qualityTree` from `qualityTree.ts`, `hookRepository`, `withQualityAt`, `withBareWorktree`, `withWorktree` and `commits` from `hookRepository.ts`, and `quality` from `cli.ts`. `yield*` them in the kit and give the kit a layer with `ChildProcessSpawner`, such as `NodeServices.layer`. A git command that exits non-zero fails with `CommandFailed` instead of throwing. `quality`, `runQuality`, `runQualityWith` and `commits` now answer `CommandResult` from `@shivaedev/command/runCommand.ts`, the shape `isolatedGit` answers: read `exitCode` where you read `status`. `Run` is gone; use `CommandResult`. `mergeBranch` answers `conflicted` only when git stopped the merge on conflicts; a merge git refuses to start, such as one of an unknown branch, fails with `CommandFailed` instead of reading as a conflict.

## 0.91.0 - 2026-12-08

### Added

- `effect/host-cors` reports every call of `HttpMiddleware.cors`, from `effect/http` or `effect/http/HttpMiddleware`, in any file, so a route cannot answer CORS beside the host. Delete the call and list the origin in identity's `trustedOrigins` or the auth declaration's `nativeOrigins`.
- the `boundaries/node-env` rule reports reads of `NODE_ENV` outside `options.owners`, so code asks `@shivaedev/environment` instead of reading the variable again.
- `effect/process-starts` reports a value import of `node:child_process` and of `ChildProcess` from `effect/process` outside tests and `test-support/`, adapters included. Run commands through `@shivaedev/command`; a long-lived child, such as a server or a supervised worker, takes a config exception with its reason.

### Changed

- starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- a failed `generate` script reports its stdout followed by its stderr instead of the two interleaved.

### Breaking

- `databaseUrlReads(source, checker)` from `@shivaedev/quality/databaseUrlReads.ts` is now `environmentReads(source, checker, isName)` from `@shivaedev/quality/environmentReads.ts`; pass `(name) => name.endsWith("DATABASE_URL")` as `isName` for the old behavior.

## 0.90.0 - 2026-12-07

### Fixed

- `runQualityWith` from `testing/adapters/cli.ts` now hands the git variables it is given, such as `GIT_CONFIG_GLOBAL`, to the git commands Quality runs, as a spawned `quality` would. Before, Quality's own configuration saw them but its git children kept the isolated values, so an in-process `quality hooks install` could not find a story's global hooks path.
- `effect/service-model` no longer reports "Initializer state carries a dependency" for a `Cache` or `ScopedCache` made with `requireServicesAt: "lookup"`, because each lookup takes its services from the caller. It still reports a lookup that closes over a service yielded in the initializer.
- `effect/service-parameters` no longer reports every parameter holding a `Redacted<string>` once a program depends on a service shaped that way, such as discord's `DiscordToken`. A service shaped like another package's data type, one with only Effect's pipe, equality, hashing and inspection methods, is now matched by its tag. A parameter that takes the service itself is still reported, and so is a foreign shape with behaviour, such as a Node server.
- `tests/wait-on-events` counts Effect's `Fiber.join` and test-story's `untilTimer` as event consumption, so a kit verb that loops or repeats while it joins a fiber or waits for a watched timer is no longer reported as polling.

### Breaking

- `run` from `@shivaedev/quality/git/command.ts` returns `CommandResult` from `@shivaedev/command/runCommand.ts`, and `GitResult` is gone. Read `result.exitCode` where you read `result.code`.

## 0.89.0 - 2026-12-07

### Added

- `effect/inline-platform-provide` reports a platform service built inline in core code, such as `Path.Path.pipe(Effect.provide(NodePath.layer))`: `Effect.provide` or `Layer.provide` of an `@effect/platform-node` or `@effect/platform-bun` layer applied directly to an Effect service tag. Yield the tag from the environment and provide the layer once at the composition root. Entry modules, `adapters/`, `test-support/`, tests and tool configs are not checked; record existing debt with `quality baseline write --rule effect/inline-platform-provide`.

### Breaking

- Quality's exported Effects that work with paths, such as `loadConfig`, the hook, baseline and inventory helpers and the `RuleServices` a rule check may require, now read `Path.Path` from the environment instead of building Node's inline. A tool that calls them directly provides `NodePath.layer` (or `NodeServices.layer`) next to the `FileSystem` it already provides; the `quality` CLI and `QualityTesting.scanned` already do.

## 0.88.0 - 2026-12-07

### Added

- `effect/boundary`'s typed half reports a call outside `adapters/` and `test-support/` to a function that an `adapters/` module declares returning a Promise. Return an Effect from the adapter (`Effect.tryPromise` with a typed failure, or `Effect.promise` for a defect) so callers `yield*` it. A call returned straight to a callback whose type an installed library or an adapter declares, such as a Vitest test body, is accepted, and so is a return type that is a Promise in only some members, such as React's `ReactNode`.
- The Biome preset turns on `noPromiseExecutorReturn`, `noUselessSpread` and `noDynamicDelete`. Give a `new Promise` executor a block body, or use `Promise.withResolvers()` for a promise that settles elsewhere or never. Pass a Set, Map or other iterable straight to `for...of` and `Promise.all` instead of spreading it into an array; to snapshot a live DOM collection, read a static list such as `element.getAttributeNames()`. Instead of deleting a computed key, keep the entries in a `Map` or build the object without the key, for example with `Object.fromEntries(Object.entries(value).filter(...))`.
- `manifests/application` reports an application whose `pnpm-lock.yaml` resolves any `@shivaedev/*` package at more than one version, naming each version and the direct dependencies that bring it. Two versions load two copies, and checks such as `instanceof` against one copy's error classes silently fail for the other's. Move the named dependencies to the release that matches platform, or remove those platform already brings.
- `quality hooks pre-commit` and `quality lint` stop before running any tool when a pnpm project's `node_modules/.pnpm/lock.yaml` differs from `pnpm-lock.yaml` or `node_modules` is missing, with `dependencies are out of date: run pnpm install.` and a `help:` line, instead of an opaque error from a tool older than the lockfile pins.

### Fixed

- The previous release did not reach npm, so this release publishes its changes.
- `testProjects` no longer preloads Node's compile cache into every test worker. Vitest flushes that cache synchronously when it stops a worker, before the worker answers, and with an empty cache the flush serializes code for every module the file loaded. In a fresh app that took the first DOM workers several seconds each, past Vitest's ten-second teardown budget on a busy CI runner, which reported `Timeout terminating forks worker`.

### Breaking

- `@shivaedev/quality/adapters/compileCache.config.ts` is removed. A project that passed it to Vitest's `execArgv` itself drops that entry.

## 0.87.0 - 2026-12-07

### Added

- The Biome preset turns on `noUnsafeReturn`, which reports a function that returns an `any` value such as `JSON.parse`'s result. Decode the value with Effect Schema instead, for example `Schema.decodeUnknownSync(Schema.fromJsonString(Shape))(text)` against the shape the function promises, or `Schema.fromJsonString(Schema.Unknown)` when callers only compare the whole value.

## 0.86.0 - 2026-12-07

### Changed

- `tests/wait-on-events` points a timed wait at `navigatedAway()` for a page departure.

### Breaking

- `scanned` and `findingsIn` moved from `@shivaedev/quality/testing/adapters/imports.ts` to `@shivaedev/quality/testing/scanned.ts` and return Effects instead of Promises. A kit yields them directly: replace `yield* Effect.promise(() => scanned(root))` with `yield* scanned(root)`. `findingsIn` dies on rejected options and fails with the rule's own failure.
- `configureRegistered` from `@shivaedev/quality/adapters/rule.ts` returns an Effect that fails with what the rule's options validation rejected with. Replace `Effect.promise(() => configureRegistered(rule, options))` with `Effect.orDie(configureRegistered(rule, options))`.
- `@shivaedev/quality/testing/adapters/run.ts` is removed. Yield the rule's check inside the story kit, which provides its services, instead of running it to a Promise.
- `linkWorkspace` moved from `@shivaedev/quality/testing/adapters/imports.ts` to `@shivaedev/quality/testing/adapters/linkWorkspace.ts`; update the import path.

## 0.85.0 - 2026-12-07

### Added

- The Biome preset turns on Biome 2.6.9's new nursery rules that fit an Effect codebase: `noArrayDelete`, `noBufferConstructor`, `noCanvasToImage`, `noConfusingArraySplice`, `noDynamicRequire`, `noImmediateMutation`, `noLateCurrentTargetAccess`, `noTailwindConflictingClasses`, `noTripleSlashReference`, `noUnsafeSqliteInterpolation`, `noUselessBind`, `noUselessDefaultAssignment`, `noUselessNestedTernary`, `noUselessSetConstruction`, `noYamlEmptyMapKeys`, `noYamlEmptyMapValues`, `noYamlEmptySequenceEntries`, `useConsistentIndexedObjectStyle`, `useEarlyContinue`, `usePackageJsonValidLicense`, `useTopLevelRequire` and `useValidNamespaceImports`. Run `pnpm format` to apply the fixes Biome offers, then fix the rest by hand; an empty YAML map such as `pull_request:` becomes `pull_request: {}`.
- In tests and test-support kits the preset turns on `noExpectToHaveBeenCalledOnce`, `noReturnInTest`, `noTestGlobals`, `useCalledWith`, `useExpectEqualityMatcher`, `useExpectToHaveBeenCalled`, `useExpectToHaveBeenCalledTimes`, `useExpectToHaveLength` and `useSpyOn`, and in test files `noTestHooks`. Move setup and cleanup out of `beforeEach`, `afterEach`, `beforeAll` and `afterAll` into the story kit's `create`, releasing resources with `Effect.addFinalizer`; kits may still register hooks.
- The Biome preset turns on the Biome 2.6.9 rules it left off that report real defects or settle one way to write a construct, among them `noAwaitInPromiseMethods`, `noConstantComparisons`, `noDuplicateMapKeys`, `noImpliedEval`, `noInvalidFetchOptions`, `noInvalidRemoveEventListener`, `noMissingThrow`, `noReturnInFinally`, `noUselessAssignment`, `noUselessAwait`, `noUselessSplice`, `noUselessTypeAssertion`, `useNullishCoalescing`, `useSetSize`, `noEnum`, `noNamespace`, `noParameterProperties`, `noProcessEnv` and, in tests and test-support kits, `useExpectToContain`. The CSS, Markdown and package.json rules among them include `noUndeclaredCustomProperties`, `noTailwindLegacyUtilities`, `useConsistentLightnessNotation`, `useLogicalProperties`, `useFencedCodeLanguage`, `useSingleTopLevelHeading`, `usePackageJsonValidCpu` and `usePackageJsonValidEngines`. Run `pnpm format` to apply the fixes Biome offers and fix the rest by hand: clear an array with `array.length = 0` instead of `array.splice(0)`, iterate with `for...of` instead of `forEach`, give each fenced code block a language such as `text`, write OKLCH lightness as a percentage, and read configuration through Effect's `Config` instead of `process.env`.
- In tests and test-support kits the Biome preset turns on `useExpectToStrictEqual`, which reports `toEqual` because it ignores prototypes, `undefined` properties and array sparseness. Replace it with `toStrictEqual`, as Biome's unsafe fix does (`biome lint --only=nursery/useExpectToStrictEqual --write --unsafe` on the test files), then repair the comparisons that start failing: compare a Schema class result with an instance of that class (`new InvoiceLine({...})`), and copy null-prototype rows, such as those `node:sqlite` returns, into plain objects or compare their entries.
- `code/unused` reports a `#` entry in a package manifest's `imports` that no module imports through, using knip 6.49's subpath check. Remove the entry, or import the module through it.

### Changed

- Quality runs Biome 2.6.9. Its existing `useArraySortCompare` now also reports `sort()` without a compare function on strings, so pass one such as `(left, right) => left.localeCompare(right)`.
- Biome 2.6.9's Baseline data marks more CSS features widely available, such as `light-dark()`, and `useBaseline` no longer reports them for any declared browser target. An application that supports a browser without such a feature keeps its own fallback.
- Quality reads `packages` and `publicHoistPattern` from `pnpm-workspace.yaml` with Effect's YAML parser, so it accepts the YAML that pnpm accepts there, such as aliases and block scalars, and refuses the whole file when any part of it is not valid YAML, including duplicate keys and tab indentation.
- An unquoted negated pattern such as `- !**/fixtures/**` is now refused, because YAML reads it as a tag; quote it as `- '!**/fixtures/**'`, as pnpm requires.
- A list item that is not a string, such as `- 1` or `- true`, is now refused instead of read as text.
- With knip 6.49, a tsconfig whose `extends` names a missing file no longer stops `code/unused`; `imports/resolvable` still reports it as TS5083. Repair the `extends` as before.

### Fixed

- `imports/admin-paths` accepts a module's `module` file as composition beside `registration` and `modules`, so the client module in `client/module.tsx` that `files/named-after-export` asks for may list its admin pages from `#modules/<name>/admin/pages.ts` without a finding. Import the admin declarations through the package's `#` alias, which `imports/aliased` requires; `admin-paths` treats the alias and a relative path alike.

## 0.84.9 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.
- Update `@shivaedev/test-story` from 0.52.11 to 0.52.12.

## 0.84.8 - 2026-12-07

### Changed

- Gitignore patterns in `.gitignore` files, `exclude` and the naming and suite glob options are matched with Effect's `IgnoreFile` and `PathFilter` modules, and the package no longer depends on `ignore`.

### Fixed

- Outside a Git repository, an anchored line of a `.gitignore`, such as `/packages/app/build/gen.ts`, now applies inside a folder that a nested `.gitignore` re-includes with `!build/`, as Git applies it. The inventory had listed such a file.

## 0.84.7 - 2026-12-06

### Fixed

- `effect/service-parameters` no longer reads services from every installed library when the repository's folder carries its package's name. It counted the `Context.Reference` values of those libraries as services, so with Effect 4.2 a parameter holding a `Duration` was reported.

## 0.84.6 - 2026-11-22

### Changed

- Update `@shivaedev/test-story` from 0.52.8 to 0.52.9.

## 0.84.5 - 2026-11-22

### Changed

- Update `@shivaedev/heavy-lock` from 0.11.5 to 0.11.6.
- Update `@shivaedev/test-story` from 0.52.7 to 0.52.8.

## 0.84.4 - 2026-11-21

### Changed

- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/skills` from 0.9.5 to 0.9.6.
- Update `@shivaedev/test-story` from 0.52.6 to 0.52.7.

## 0.84.3 - 2026-11-21

### Fixed

- Quality run from a pre-commit hook that another hook manager wrote, in a linked worktree, leaves out the files that the `.gitignore` files above a source folder ignore, as a run from a shell does. Git hands such a hook `GIT_DIR` without `GIT_WORK_TREE`, and each git call from a source folder took that folder as the top of the work tree, so `quality lint` reported git-ignored build output and `quality baseline tighten` kept its debt. Quality now finds the top of the worktree once, also when the hook starts it in a package folder (as `cd app && quality lint` does), and keeps the hook's `GIT_DIR` and `GIT_INDEX_FILE`. A separate git dir that git does not find from the folder Quality starts in, such as a dotfiles repository, keeps that folder as the top, as git defines it. A hook no longer needs to clear `GIT_DIR` before it runs quality.

## 0.84.2 - 2026-11-21

### Changed

- Update `@shivaedev/test-story` from 0.52.5 to 0.52.6.

## 0.84.1 - 2026-11-21

### Quality rules

- `structure/no-barrel` no longer reports an exported const whose value is written `satisfies AppModule`, with `AppModule` imported from `@shivaedev/server/AppModule.ts` by name or through a namespace import, such as `export const water = { module: Water, services: waterRepositories } satisfies AppModule;`. That is the registration build's generator lists in the server's module list, so a module's `server/registration.ts` passes as the generator asks for it. The same object cast `as AppModule`, typed `: AppModule`, written `satisfies` another type or with no `satisfies` is still reported as a second name. An application that recorded such registrations as debt, or listed them by hand in one file to avoid the finding, moves each into its module's `server/registration.ts` and runs `quality baseline prune` to drop the cleared entries.

## 0.84.0 - 2026-11-21

### Changed

- A file that binds `globalThis`, `window` or `self` itself, such as a parameter named `window`, no longer gets a browser I/O finding for members of that binding, as a bare name the file binds was already exempt.

### Quality rules

- `biome/plugin`: the `ambient-runtime` plugin reports the browser I/O globals `fetch`, `localStorage`, `sessionStorage`, `indexedDB`, `WebSocket`, `EventSource`, `Worker` and `SharedWorker` in five more forms outside `adapters/`, `test-support/` and tests: a shorthand property (`{ fetch }`), a local re-export (`export { fetch }` or `export { fetch as send }`), computed access with a string literal on `globalThis`, `window` or `self` (`window["localStorage"]`, `self?.["indexedDB"]`), optional member access on those receivers (`globalThis?.fetch`), and object destructuring from them in a variable declaration with an unquoted key (`const { fetch: send } = globalThis`). Fix each finding by moving the call behind a module in `adapters/` that returns an Effect, or by sending HTTP requests through Effect's `HttpClient`. Record existing findings with `quality baseline write --rule biome/plugin`.

## 0.83.4 - 2026-11-21

### Fixed

- The `ambient-runtime` Biome plugin finds bare browser I/O globals by matching identifier expressions instead of every syntax node. A Biome run with Quality's preset over the starter app takes 0.8 s instead of 2.7 s (0.5 s before the browser I/O ban), and the plugin reports the same findings.

## 0.83.3 - 2026-11-21

### Changed

- Update `@shivaedev/test-story` from 0.52.3 to 0.52.4.

## 0.83.2 - 2026-11-21

### Fixed

- `files/named-after-export` now accepts a file whose one export is a `clientModule(...)` from `@shivaedev/react/client/module.ts`, such as `src/modules/notes/client/module.tsx` exporting `notesModule`, whose name repeats the `modules` folder, as it accepts an operation file.

## 0.83.1 - 2026-11-21

### Changed

- Update `@shivaedev/test-story` from 0.52.1 to 0.52.2.

## 0.83.0 - 2026-11-21

### Added

- `imports/runtime` reports a named import or re-export of `RouterProvider` from `@tanstack/react-router` in production code of a package that depends on `@shivaedev/react`, directly or through `@shivaedev/platform`. TanStack's provider does not tell `useFirstSettled` when the first route has rendered, so a first screen held for it is revealed onto loading states. On upgrade an application that still mounts TanStack's provider gets one finding per import; change it to `import { RouterProvider } from "@shivaedev/react/RouterProvider.ts"`, which takes the same props. Specs and `test-support/` are not checked.

## 0.82.1 - 2026-11-21

### Fixed

- in a checkout without Git, the `.gitignore` files decide which imported files are ignored output, as they decide which files are sources, so an export that only generated output imports counts as used there too.

## 0.82.0 - 2026-11-21

### Added

- `effect/adapter-bridges` reports each production module in an `adapters/` folder that uses nothing Quality forbids elsewhere, so `adapters/` holds only code that needs it. A module stays when `effect/boundary` in either half, `effect/adapter-imports`, `effect/context-capture`, `effect/unsafe-calls`, the hidden-cast checks of `suppressions/no-double-cast` or the runtime and browser I/O bans of the `ambient-runtime` Biome plugin would report it outside `adapters/`, and every `Effect.promise` or `Effect.tryPromise` keeps a module there too, whatever its callback returns, although `effect/boundary` reports such a bridge outside `adapters/` only when its callback calls an imported library; a dynamic `import()` of the repository's own module, Effect or a `@shivaedev` package does not count. A service folder stays whole while any of its modules does. Those rules now also read `adapters/` and the engine keeps what they find there as evidence instead of reporting it. The rule runs in CI and with `quality lint --full`. To adopt it, update imports of the moved Platform modules below, run `quality lint --full`, and move each reported `adapters/` module of the application out of `adapters/`, usually to the parent folder, or record the findings with `quality baseline write --rule effect/adapter-bridges`.
- a `Finding` may set `unsafe: true` when it reports something `adapters/` permits; the engine then drops it in `adapters/` and `test-support/` and counts it as evidence for `effect/adapter-bridges`. A `Finding` may instead set `evidenceOnly: true`: the engine never reports it anywhere, and in `adapters/` it still counts as evidence, so a repository's own rule can keep a module in `adapters/` for something it accepts elsewhere.

### Breaking

- import from `@shivaedev/quality/ImportAnalysisFailure.ts` instead of `@shivaedev/quality/adapters/ImportAnalysisFailure.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/TestOutput.ts` instead of `@shivaedev/quality/adapters/TestOutput.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/agentLinkFindings.ts` instead of `@shivaedev/quality/adapters/agentLinkFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/asciiFindings.ts` instead of `@shivaedev/quality/adapters/asciiFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/asymmetricMatcher.ts` instead of `@shivaedev/quality/adapters/asymmetricMatcher.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/browserDiagnostic.ts` instead of `@shivaedev/quality/adapters/biome/browserDiagnostic.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/browserTargets.ts` instead of `@shivaedev/quality/adapters/biome/browserTargets.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/configs.ts` instead of `@shivaedev/quality/adapters/biome/configs.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/pluginContract.ts` instead of `@shivaedev/quality/adapters/biome/pluginContract.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/resolvePackage.ts` instead of `@shivaedev/quality/adapters/biome/resolvePackage.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/rootConfig.ts` instead of `@shivaedev/quality/adapters/biome/rootConfig.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/toolContractDefaults.ts` instead of `@shivaedev/quality/adapters/biome/toolContractDefaults.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/vitestEntry.ts` instead of `@shivaedev/quality/adapters/biome/vitestEntry.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/biome/withExceptionConfig.ts` instead of `@shivaedev/quality/adapters/biome/withExceptionConfig.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/bodyReference.ts` instead of `@shivaedev/quality/adapters/bodyReference.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/bodyReferences.ts` instead of `@shivaedev/quality/adapters/bodyReferences.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/browserLibraryType.ts` instead of `@shivaedev/quality/adapters/browserLibraryType.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/buildEntryPaths.ts` instead of `@shivaedev/quality/adapters/buildEntryPaths.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/buildEntryValue.ts` instead of `@shivaedev/quality/adapters/buildEntryValue.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/buildHelper.ts` instead of `@shivaedev/quality/adapters/buildHelper.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/bundlerExternals.ts` instead of `@shivaedev/quality/adapters/bundlerExternals.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/bundlerSources.ts` instead of `@shivaedev/quality/adapters/bundlerSources.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/bundlerTargets.ts` instead of `@shivaedev/quality/adapters/bundlerTargets.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/callbackEscapes.ts` instead of `@shivaedev/quality/adapters/callbackEscapes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/callerContextData.ts` instead of `@shivaedev/quality/adapters/callerContextData.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/catalogEntries.ts` instead of `@shivaedev/quality/adapters/catalogEntries.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/catalogWorkspace.ts` instead of `@shivaedev/quality/adapters/catalogWorkspace.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/changeKeyApi.ts` instead of `@shivaedev/quality/adapters/changeKeyApi.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/changeKeyCheck.ts` instead of `@shivaedev/quality/adapters/changeKeyCheck.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/changeKeyLiterals.ts` instead of `@shivaedev/quality/adapters/changeKeyLiterals.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/clientHandle.ts` instead of `@shivaedev/quality/adapters/clientHandle.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/composedContext.ts` instead of `@shivaedev/quality/adapters/composedContext.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/containerDependency.ts` instead of `@shivaedev/quality/adapters/containerDependency.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/contextCaptureCheck.ts` instead of `@shivaedev/quality/adapters/contextCaptureCheck.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/databaseUrlFindings.ts` instead of `@shivaedev/quality/adapters/databaseUrlFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/databaseUrlReads.ts` instead of `@shivaedev/quality/adapters/databaseUrlReads.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/declaration-files/initialize.ts` instead of `@shivaedev/quality/adapters/declaration-files/initialize.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/declaration-files/parse.ts` instead of `@shivaedev/quality/adapters/declaration-files/parse.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/declaration-files/reader.ts` instead of `@shivaedev/quality/adapters/declaration-files/reader.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/declaration-files/service.ts` instead of `@shivaedev/quality/adapters/declaration-files/service.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/declarationTagParameter.ts` instead of `@shivaedev/quality/adapters/declarationTagParameter.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/engineEscapes.ts` instead of `@shivaedev/quality/adapters/engineEscapes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/fixJsxConditionals.ts` instead of `@shivaedev/quality/adapters/fixJsxConditionals.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/foreignCallback.ts` instead of `@shivaedev/quality/adapters/foreignCallback.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/foreignResources.ts` instead of `@shivaedev/quality/adapters/foreignResources.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/frameworkCallback.ts` instead of `@shivaedev/quality/adapters/frameworkCallback.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/frameworkOwner.ts` instead of `@shivaedev/quality/adapters/frameworkOwner.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/freshObject.ts` instead of `@shivaedev/quality/adapters/freshObject.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/ignore.ts` instead of `@shivaedev/quality/adapters/ignore.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/importedCall.ts` instead of `@shivaedev/quality/adapters/importedCall.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/imports/analysisFailure.ts` instead of `@shivaedev/quality/adapters/imports/analysisFailure.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/imports/browserChecker.ts` instead of `@shivaedev/quality/adapters/imports/browserChecker.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/imports/fakeReferences.ts` instead of `@shivaedev/quality/adapters/imports/fakeReferences.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/imports/sourceGraph.ts` instead of `@shivaedev/quality/adapters/imports/graph.ts`, which moved out of `adapters/` beside the existing `imports/graph.ts`; import its function as `sourceGraph` instead of `graph`.
- import from `@shivaedev/quality/imports/projects.ts` instead of `@shivaedev/quality/adapters/imports/projects.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/indirectServiceReferences.ts` instead of `@shivaedev/quality/adapters/indirectServiceReferences.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/isToolConfig.ts` instead of `@shivaedev/quality/adapters/isToolConfig.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/knip/entryPointFindings.ts` instead of `@shivaedev/quality/adapters/knip/entryPointFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/knip/findings.ts` instead of `@shivaedev/quality/adapters/knip/findings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/knip/mockEntries.ts` instead of `@shivaedev/quality/adapters/knip/mockEntries.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/knip/sourceConfig.ts` instead of `@shivaedev/quality/adapters/knip/sourceConfig.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/localFunctions.ts` instead of `@shivaedev/quality/adapters/localFunctions.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/manifestInventory.ts` instead of `@shivaedev/quality/adapters/manifestInventory.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/manifestReader.ts` instead of `@shivaedev/quality/adapters/manifestReader.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/manifestSorting.ts` instead of `@shivaedev/quality/adapters/manifestSorting.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/mappedBuildBindings.ts` instead of `@shivaedev/quality/adapters/mappedBuildBindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/moduleResolver.ts` instead of `@shivaedev/quality/adapters/moduleResolver.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/nonEmptyContext.ts` instead of `@shivaedev/quality/adapters/nonEmptyContext.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/outcomeAssertions.ts` instead of `@shivaedev/quality/adapters/outcomeAssertions.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/outsideImportFindings.ts` instead of `@shivaedev/quality/adapters/outsideImportFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/ownedServiceParameters.ts` instead of `@shivaedev/quality/adapters/ownedServiceParameters.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/parameterOrigins.ts` instead of `@shivaedev/quality/adapters/parameterOrigins.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/plainFunction.ts` instead of `@shivaedev/quality/adapters/plainFunction.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/positiveRefusalFindings.ts` instead of `@shivaedev/quality/adapters/positiveRefusalFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/presenceCheck.ts` instead of `@shivaedev/quality/adapters/presenceCheck.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/pureReader.ts` instead of `@shivaedev/quality/adapters/pureReader.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/queueReadoutFindings.ts` instead of `@shivaedev/quality/adapters/queueReadoutFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/queueTestingOrigin.ts` instead of `@shivaedev/quality/adapters/queueTestingOrigin.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/reachableBuilds.ts` instead of `@shivaedev/quality/adapters/reachableBuilds.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/reactComponent.ts` instead of `@shivaedev/quality/adapters/reactComponent.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/repositoryPathFindings.ts` instead of `@shivaedev/quality/adapters/repositoryPathFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/scriptPaths.ts` instead of `@shivaedev/quality/adapters/scriptPaths.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceAccess.ts` instead of `@shivaedev/quality/adapters/serviceAccess.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceAssemblyImports.ts` instead of `@shivaedev/quality/adapters/serviceAssemblyImports.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceAssemblySyntax.ts` instead of `@shivaedev/quality/adapters/serviceAssemblySyntax.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceDefinitionProblems.ts` instead of `@shivaedev/quality/adapters/serviceDefinitionProblems.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceFolderFindings.ts` instead of `@shivaedev/quality/adapters/serviceFolderFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceIdFindings.ts` instead of `@shivaedev/quality/adapters/serviceIdFindings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceModelCheck.ts` instead of `@shivaedev/quality/adapters/serviceModelCheck.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceModelSyntax.ts` instead of `@shivaedev/quality/adapters/serviceModelSyntax.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceOperationProblems.ts` instead of `@shivaedev/quality/adapters/serviceOperationProblems.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/serviceStateProblems.ts` instead of `@shivaedev/quality/adapters/serviceStateProblems.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/sharedErrorCatalog.ts` instead of `@shivaedev/quality/adapters/sharedErrorCatalog.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/spawnedEntries.ts` instead of `@shivaedev/quality/adapters/spawnedEntries.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/specReaderSources.ts` instead of `@shivaedev/quality/adapters/specReaderSources.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/standardSchema.ts` instead of `@shivaedev/quality/adapters/standardSchema.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/storyProgram.ts` instead of `@shivaedev/quality/adapters/storyProgram.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/typeScriptProgram.ts` instead of `@shivaedev/quality/adapters/typeScriptProgram.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/units/runtime.ts` instead of `@shivaedev/quality/adapters/units/runtime.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/units/runtimeImports.ts` instead of `@shivaedev/quality/adapters/units/runtimeImports.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/units/runtimeOrigins.ts` instead of `@shivaedev/quality/adapters/units/runtimeOrigins.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/units/runtimeUse.ts` instead of `@shivaedev/quality/adapters/units/runtimeUse.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/valueType.ts` instead of `@shivaedev/quality/adapters/valueType.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/vitestContractPaths.ts` instead of `@shivaedev/quality/adapters/vitestContractPaths.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/naming/plainData.ts` instead of `@shivaedev/quality/naming/adapters/plainData.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/rules/stories/authTables.ts` instead of `@shivaedev/quality/rules/stories/adapters/authTables.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/rules/stories/eventConsumption.ts` instead of `@shivaedev/quality/rules/stories/adapters/eventConsumption.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/rules/stories/failureDeadline.ts` instead of `@shivaedev/quality/rules/stories/adapters/failureDeadline.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/rules/stories/outcomeShapes.ts` instead of `@shivaedev/quality/rules/stories/adapters/outcomeShapes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/rules/stories/realTime.ts` instead of `@shivaedev/quality/rules/stories/adapters/realTime.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/rules/stories/sqlTables.ts` instead of `@shivaedev/quality/rules/stories/adapters/sqlTables.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/rules/stories/sqlTokens.ts` instead of `@shivaedev/quality/rules/stories/adapters/sqlTokens.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/testing/assertThat.ts` instead of `@shivaedev/quality/testing/adapters/assertThat.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/testing/packageExports.ts` instead of `@shivaedev/quality/testing/adapters/packageExports.ts`, which moved out of `adapters/`.
- import from `@shivaedev/quality/testing/storySpecFiles.ts` instead of `@shivaedev/quality/testing/adapters/storySpecFiles.ts`, which moved out of `adapters/`.

## 0.81.1 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.14.0 to 0.14.1.
- Update `@shivaedev/test-story` from 0.50.1 to 0.50.2.

## 0.81.0 - 2026-11-20

### Added

- `effect/boundary` reports, in its typed half, every call whose resolved signature an installed library declares and whose return type has a callable `then`, alone or in a union (a `Promise`, a `PromiseLike`, a subclass such as an SDK's `APIPromise`, an intersection with a Promise or a thenable query builder), outside `adapters/`, `test-support/` and tests. It sees what the import-based bridge check could not: a received library value's method, such as `client.createQueue()`, called inside `Effect.tryPromise` or anywhere else, and a function that returns a library's Promise to its caller. A call that is awaited, chained with `.then` or bridged from an imported binding keeps its single finding from the local half. Declarations from `effect`, `@effect/*`, `@shivaedev/*`, workspace packages, TypeScript's default library and globals are not library Promises.
- Applications get new findings in CI and in `quality lint --full` where their core code calls a library that returns a Promise. Move each call into a module under `adapters/` that returns an Effect, for example `Effect.tryPromise(() => auth.api.signUpEmail({ body }))` behind a `signUpEmail(auth, account)` adapter, and record the rest as existing debt with `quality baseline write --rule effect/boundary`.

## 0.80.0 - 2026-11-20

### Added

- `effect/boundary` reports every way to start Effects outside the caller's runtime, not only `Effect.run*`: `ManagedRuntime.make`, `Runtime.makeRunMain`, the `makeRuntime`, `makeRuntimePromise`, `runtime` and `runtimePromise` of `FiberSet`, `FiberMap` and `FiberHandle`, and a platform runtime's `runMain`, through imports and aliases, outside entry modules, `adapters/`, `test-support/`, tool configs and tests.
- An entry module is now named `cli`, `main`, `entry` or `*-cli`, calls `runMain` at its top level, or has an `import.meta.main` or `fileURLToPath(import.meta.url) === process.argv[1]` guard. A `runMain` inside a function or an export, such as `export function start() { NodeRuntime.runMain(program) }` or `export const run = NodeRuntime.runMain({ teardown })`, no longer makes its module an entry module: `effect/boundary` reports it, and the module loses the entry-module allowances of `effect/adapter-imports` (`node:process`) and of the `ambient-runtime` plugin.
- The `ambient-runtime` Biome plugin reports `setInterval`, `clearInterval`, `clearTimeout`, `requestAnimationFrame`, `cancelAnimationFrame`, `requestIdleCallback` and `cancelIdleCallback`, bare or through `globalThis.` or `window.`, beside `setTimeout` and `queueMicrotask`, and `crypto.getRandomValues`, bare or through `globalThis.`, beside the other cryptographic randomness. Use Effect's sleep, schedules and fibers, and `SecureRandom`.
- The `ambient-runtime` Biome plugin reports the browser I/O globals `fetch`, `localStorage`, `sessionStorage`, `indexedDB`, `WebSocket`, `EventSource`, `Worker` and `SharedWorker`, bare or through `globalThis.`, `window.` or `self.`, in client, server and shared code alike, outside `adapters/`, `test-support/` and tests. Send requests through Effect's `HttpClient` and bridge storage, sockets and workers in an `adapters/` module that returns an Effect. A name the file binds itself, such as a parameter named `fetch`, a property such as `target.fetch`, and DOM access in client code are not reported.
- Applications get new findings where their core code uses these things. Fix each one where Effect has an equivalent, move what a library forces into `adapters/`, and record the rest as existing debt with `quality baseline write --rule effect/boundary --rule effect/adapter-imports --rule biome/plugin`.

## 0.79.0 - 2026-11-20

### Added

- `react/nested-components` reports a component or hook defined inside another function. A component is a PascalCase function or class that returns JSX (directly, in a branch or an array, through a `const` that holds it, from a callback such as the one given to `.map`, or through `createElement`), or one that the same function renders as an element, passes as a JSX attribute value or gives to `createElement`, so a function under a PascalCase key that returns no JSX, such as a failure handler keyed by an error tag (`failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) }`) or an Effect `catchTags` handler, is no longer reported.
- `operations/old-form` reports each module still written in the old operation form once, at its contract: a `contract` named by a string literal that lists queries or commands, whose operations are declared without `run`, served by a hand-written handler map and registered as `group` plus `handlers`. The finding names the module. Move the module to `defineModule`, or record the modules left with `quality baseline write --rule operations/old-form`, which records only this rule's findings, and each move lowers the count. A contract that lists only streams, the host's own `platform.` protocol contracts and test code are accepted. The repair points to the framework guide's section on moving an existing module.
- A rule can declare `needs: "type-checker"` when it builds a TypeScript program of its own. A run checks those rules before its syntax rules, so their programs are gone before the run keeps one syntax tree per source.
- `effect/unsafe-calls` reports bare calls of Effect's `…Unsafe` functions in core code, which throw on bad input or act at once outside an Effect: functions imported from `effect` or `@effect/*` such as `DateTime.makeUnsafe` or `Queue.offerUnsafe`, such a function passed as a callback, and member calls on a value such as `reactivity.registerUnsafe(keys, changed)`. Applications get a finding for each one outside `adapters/`, `test-support/`, tests and tool configs. Fix it with the safe counterpart the finding names (`DateTime.make` and `Duration.fromInput` return an Option, a `Duration` constructor builds a fixed value, `Queue.offer` is an Effect, `Stream.callback` turns a callback into a stream), or move a real synchronous side effect into an `Effect.sync`, `Effect.try` or `Effect.suspend` thunk, which also accepts a callback written inside it. Record what remains with `quality baseline write --rule effect/unsafe-calls`.

### Changed

- Every syntax rule in a run and the story program read one shared tree per source instead of parsing each source again. The trees are created after the type-checking rules and released at the end of the run. Findings do not change.
- The `quality` executable runs under a heap limit that it sets itself, so no script passes a Node flag: 2048 MB for a fast lint and 3072 MB for a run of every rule (a lint or pre-commit hook in CI, in a cloud session or with `--full`, and `fix`, `baseline` and `exceptions`). A run that reaches the limit exits with `2` and a last line naming the limit and how to raise it; a limit set through `NODE_OPTIONS=--max-old-space-size=<megabytes>` is kept as it is.
- `effect/unsafe-calls` exempts a bare Effect `…Unsafe` call only inside an object-literal or class member named `…Unsafe`, which implements an unsafe member of an interface, such as `makeUnsafe: () => wire.makeUnsafe()`. A function or variable named `…Unsafe`, such as `function parseUnsafe(header) { return DateTime.makeUnsafe(header) }`, no longer silences the finding: use the safe counterpart the finding names inside it.

### Breaking

- the Biome preset leaves `noNestedComponentDefinitions` and `noComponentHookFactories` off, because `react/nested-components` replaces them. Baseline entries for `biome/lint/correctness/noNestedComponentDefinitions` or `biome/lint/correctness/noComponentHookFactories` no longer cover anything: run `quality baseline write --rule react/nested-components` to record the nested components they covered under the new rule, then `quality baseline prune` to drop the old entries.

## 0.78.6 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/test-story` from 0.49.0 to 0.49.1.

## 0.78.5 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- `noShadowRestrictedNames` no longer reports Effect's root modules named after a global (`Array`, `BigInt`, `Boolean`, `Function`, `Number`, `RegExp`, `String`, `Symbol`) when they are imported from `effect` under their own names. Every other shadowing of a restricted name, including those names imported from another module or renamed from another `effect` export, is still reported.

## 0.78.4 - 2026-11-19

### Changed

- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/test-story` from 0.48.0 to 0.48.1.

## 0.78.3 - 2026-11-18

### Changed

- Update `@shivaedev/skills` from 0.9.2 to 0.9.3.
- Update `@shivaedev/test-story` from 0.47.3 to 0.48.0.

## 0.78.2 - 2026-11-18

### Changed

- Update `@shivaedev/test-story` from 0.47.2 to 0.47.3.

## 0.78.1 - 2026-11-18

### Fixed

- `quality fix` no longer rewrites a ternary that picks the larger or smaller of two values into `Math.max` or `Math.min`. Biome's unsafe fix also rewrote `a.at < b.at ? b.at : a.at` when `at` is a `Date` field, which left code that no longer typechecks. `complexity/useMathMinMax` still reports the ternary; write `Math.max` for numbers by hand, and compare `getTime()` for dates.

## 0.78.0 - 2026-11-11

### Added

- `tests/raw-servers` reports a `test-support/` module that creates a `node:http`, `node:https` or `node:net` server and listens on a port itself, including a free-port probe. Hand a Node HTTP server to `loopbackServer` from `@shivaedev/test-story/server/adapters/loopback.ts`, which listens on a loopback port and closes it with the story's scope, or fake an outside HTTP API with `fakeHttpService` from `@shivaedev/test-story/server/fakeHttpService.ts`. Servers listening on a Unix socket path and `node:net` servers that handle their own sockets are accepted.

### Changed

- `files/named-after-export` accepts a file named like its own folder in any case, so a feature folder `notes/` can hold `Notes.ts` exporting `Notes`. The file name still follows its export's case.
- `files/named-after-export` accepts a folder's main file whose name matches the folder's ignoring case and separators: `reading-lists/ReadingLists.ts` exporting `ReadingLists` passes, while `reading-lists/ReadingListsItems.ts` still repeats its folder.
- `files/named-after-export` lets a file whose one export is a `query` or `command` from `@shivaedev/contract/operation.ts` repeat words of the folders above it, so `reading-lists/server/List.ts` exporting `List` passes. The file is still named after its operation, case included, and other files beside it, such as `reading-lists/server/listRows.ts`, still may not repeat a folder.
- An import of a generated file that the generator does not write is reported by `imports/resolvable`, which names the module file that would define it, and `docs/references` reports a path to one, instead of accepting any path into a declared folder.

### Fixed

- `imports/runtime` takes a file that calls `defineModule` as server code, so a defined module may import server code, and client or shared code that imports the module itself is reported with the generated client as the repair. It no longer follows a generated client's type import of its own module.
- `imports/fences` no longer follows a generated client's type import of its own module, so a page that imports another package's generated client needs no exception for the module behind it; the client's value imports still count.
- `imports/resolvable` accepts another workspace package's import of a file in a declared generated folder, such as `@scope/notes/generated/Notes.ts`, before the generator writes it.
- `docs/references` accepts a module path or a link into a declared generated folder before the generator writes the file.
- `effect/service-parameters` accepts comparing a tag that a function only hands to a `.middleware(tag)` declaration or `Context.pick` with `undefined` or `null`, such as `tag === undefined` or `options?.middleware !== undefined`, because that only tests whether an optional tag is present. Code that read a property such as `tag?.key` to get past the rule can compare the tag itself. Returning, storing, yielding or calling the tag is still reported.

### Breaking

- `imports/resolvable` takes no `generated` option, and a config that sets it is refused. Delete the option from `quality.config.ts`: Quality knows that the generator writes to `src/generated` at the project's root and in each workspace package. `RuleInputs.generated` is gone with it.
- `quality lint`, which the pre-commit hook and `quality ci` run too, first runs the `generate` script of the project's `package.json` through its package manager, so a fresh checkout, a newly written module and a deleted `src/generated` lint the same as an up-to-date tree. A project without a `generate` script runs nothing. When the script fails, the run stops with its output and exit code 2. A `generate` script that must not run before every lint, such as a database client generator, a migration writer that can prompt or a slow generator, gets another name.

## 0.77.0 - 2026-11-11

### Added

- `effect/boundary` reports an `Effect.promise` or `Effect.tryPromise` bridge outside `adapters/` and `test-support/` whose callback calls a binding imported from an outside library: any import other than `effect`, `@effect/*`, `@shivaedev/*`, a workspace package, a relative path, a `#` alias or a Node builtin. Move that bridge into a module under `adapters/` that returns an Effect.
- The `biome` rule runs the Biome rules that need its project scanner, those of Biome's `project` and `types` domains such as `noFloatingPromises`, `noUndeclaredDependencies` and `useTailwindSortedClasses`, as its scanner half, in CI and with `quality lint --full`. A fast run's Biome turns them off and runs without the scanner, which takes its memory from 1.1 to 1.2 GB to about 0.4 GB in Quality's own repository, names `biome scanner half` in its closing line and sets aside the exceptions that name those rules. A fast run and the scanner half together report exactly what the rule reported before. A local `quality lint`, and so the default commit hook, no longer reports findings of those rules; they fail in CI or with `quality lint --full`. Only a commit hook with `preCommit: "staged"`, which runs Biome's full config on the staged files, still reports them on commit.
- Baseline entries for Biome findings record the scanner half's share as `deep`, as for the other split rules. Run `quality baseline prune` once, as a full run reminds you to, so a fast run judges existing Biome entries exactly instead of as upper bounds.
- `imports/resolvable` accepts a tracked `README.md` in a declared `generated` folder, beside `.gitkeep` and `.keep`, so the folder can name the command that writes its output.
- Quality follows imports through modules the sources import that git ignores, such as generated output, without reporting them: `imports/runtime` and transitive fences report the checked file whose import reaches forbidden code through them, naming the chain, and `code/unused` counts their imports as uses.
- A rule definition may declare `depth: "deep"`, and local rules from `defineRule` may declare it the same way; every other rule is fast. `quality lint` runs only the fast rules unless the environment sets `CI`, `CLAUDE_CODE_REMOTE` is `true` or `--full` is passed, and `--fast` forces the fast set. A fast run ends with a line naming each deep rule it skipped and how to run it; a full run ends with a line naming the deep rules it checked. A fast run sets the baseline entries and exceptions of the rules it skipped aside, so they are neither stale nor loose. `baseline write`, `tighten`, `prune` and `fix` always run every rule and refuse `--fast`.
- Rule inputs carry `typeScript`, an Effect of a TypeScript program, its type checker and the `ts` module that built them, over the scanned sources, so local rules can read types without importing Quality's internal modules or their own `typescript`. Every rule in a run that asks for it receives the same program, built at most once and only on first use. A configured check called by hand builds one from `root` and `sources` when its inputs leave `typeScript` out.
- A rule definition may declare `deepHalf: { check, name }`. Its `check` runs on every lint, `deepHalf.check` runs only where deep rules run (CI, a Claude Code cloud session and `quality lint --full`), and both report under the rule's id. A fast run names each skipped half in its closing line as the rule id followed by `name`. `Rule.configure` still returns a `check` that runs both halves.
- A baseline entry of a rule with a deep half records `deep`, how many of its `count` violations the deep half reports: `{"path":"src/sync.ts","rule":"effect/boundary","count":5,"deep":2}`. `baseline write`, `tighten` and `prune` write it, and lower the fast and deep shares separately. A fast run judges the fast share exactly, so a fixed syntax finding makes the entry loose and the commit check asks for `quality baseline tighten --staged`, and an added one fails. A full run judges the total. The merge driver takes the minimum of each share when both sides record it, and merges the totals as before when either side does not.
- A rule definition may declare `needs`, what it takes from the run: `"story-program"` runs it among the rules that read the story program, which the run builds once for them and drops after the last of them, whatever the rule's tier; `"child-process"` marks a check that runs a child process, such as Biome or Knip.
- `preCommit: "staged"` in `quality.config.ts` makes the pre-commit hook run only Biome's lint and format checks on the staged content of the staged files, skipping the full lint and the `typecheck` and `quality:commit` scripts. A Claude Code cloud session, where `CLAUDE_CODE_REMOTE` is `true`, still runs the full checks. Without the setting the hook is unchanged.

### Changed

- `effect/adapter-imports` reports only value imports of Node builtins outside `adapters/`. Using or exposing a library's types and calling a library function that returns a plain value need no adapter in core or client code, so applications get fewer findings from this rule and need no change for it.
- `effect/service-parameters` accepts a foreign resource passed between functions in any folder, and a default export implementing an imported foreign `Plugin` type is accepted in any folder.
- `effect/boundary`, `effect/service-parameters` and `effect/adapter-imports` describe `adapters/` as the one place for what Quality forbids elsewhere because a library requires it.
- `manifests/no-test-kits` treats `@shivaedev/build` as test tooling, so its `vitest` peer is accepted.
- The built-in rules that ask the TypeScript type checker (`effect/service-parameters`, `effect/service-model`, `effect/context-capture`, `effect/rpc-boundary`, `effect/sql-transact`, `effect/shared-error-classes`, `boundaries/imported-change-keys` and the typed checks of `suppressions/no-double-cast`) share one program per workspace package in a lint, and each package's program is dropped before the next is built. Before, each rule built its own programs. A lint of this repository finished about 15 percent sooner with the same peak memory and the same findings.
- A lint starts Biome and Knip before the rules that run in Quality's own process, so their child processes no longer start late and hold up the end of the run.
- `quality lint` judges Biome exceptions from its one Biome run, which reports the declared rules and sets their findings aside, instead of a second Biome run over the declared files.
- `effect/service-parameters` is a deep rule. A local `quality lint`, and the pre-commit hook outside a Claude Code cloud session, no longer report it; CI and `quality lint --full` still do.
- The type-checking rules that share each package's program prepare and run only the checks of the rules in the run, so a fast lint no longer pays for `effect/service-parameters`. A rule waiting for that shared walk no longer holds one of the two rule slots, and deep rules run one at a time after the others.
- The rule story kit's `gate()` runs `quality lint --full`, so a story sees deep rules' findings in every environment.
- `runQuality` and `quality` from the testing adapters no longer pass the host's `CI` or `CLAUDE_CODE_REMOTE` to the run, so a story lints the same rule set on a laptop and in CI. `runQualityWith(root, variables, ...args)` runs with the variables a story states.
- `effect/context-capture` type-checks only the files with a call that could re-provide a context: `provideContext`, `runPromiseWith` or `runForkWith` by name or through an import, destructured or local alias, or a `provide` whose last argument is neither a `Layer.…` expression nor a name ending in `Layer` or `Live` or named `layer`. It builds a program rooted at those files instead of joining the package walk, so a lint takes less time and memory. A runner re-exported under another name through a local module is no longer seen.
- `effect/service-model` builds a program rooted at the files that call `defineService` instead of joining the package walk; TypeScript loads the operation files they import.
- A lint parses fewer source files more than once. The story rules and the story program now read one tree per source, released with the story program, and `boundaries/imported-change-keys`, `effect/service-model` and the typed half of `effect/boundary` skip sources they cannot match without parsing them. On this repository a fast lint makes about 16 % fewer parses and spends about 2 s less parsing. Findings and the largest live heap do not change.
- A lint drops the story program after the last rule that reads it, instead of keeping it until the run ends, and the package walk parses installed declarations into a registry of its own. Measured on Platform's own repository, the heap a run keeps after the walk goes from about 0.8 GB to 0.1 GB, and at the end of the run from 1.5 GB to 0.2 GB. The findings do not change.
- `effect/boundary` and `suppressions/no-double-cast` split into a syntax half that runs on every lint and a typed half that runs where deep rules run. Together they report exactly what each rule reported before. A local `quality lint` no longer reports `effect/boundary`'s calls to throwing helpers imported from other modules, `Effect.sync` bodies that reach one, or Promise-typed parameters, nor `suppressions/no-double-cast`'s readonly writes and SQL row generics on a tag other than `sql`; CI and `quality lint --full` still do. Calls to throwing helpers defined in the same module are still reported locally.
- Until an application runs `quality baseline prune` once to record `deep` in its `effect/boundary` and `suppressions/no-double-cast` entries, a local commit does not lock in fixed debt for these two rules: a fast run treats such an entry as an upper bound, and a full run notes how many entries still lack it. Earlier Quality versions refuse a shard line with `deep` as invalid, so every checkout and worktree of a repository must be on this version before `deep` is recorded; to roll back, remove the field by hand first.
- `quality baseline tighten` and `prune` print one line for each file whose deep half now reports more findings than its entry allows, which CI then reports.
- The closing line counts deep checks rather than deep rules: `quality: fast run skipped 3 deep checks (effect/boundary typed half, effect/service-parameters, suppressions/no-double-cast typed half); …`, and a full run ends with `quality: full run ran 3 deep checks (…).`
- `effect/rpc-boundary` and `effect/shared-error-classes` read syntax and no longer build a TypeScript program, so a lint takes less time.
- `effect/rpc-boundary` sees `rpcBoundary` and `rpcBoundaryHandlers` imported by name or as a namespace from `@shivaedev/errors`; it no longer follows a boundary re-exported through a local module or assigned to a local alias. A group method named `of` accepts a module only on a group built in it or on a member chain such as `Notes.application.of`, so a service tag's `of` never accepts a module.
- `effect/shared-error-classes` reads literal tags from `TaggedError` and `TaggedErrorClass` constructors, `readonly _tag` literals and subclasses of shared or same-file tagged classes; a tag passed as a constant or through an aliased constructor is no longer seen.
- `quality lint` parses each installed and TypeScript library declaration file once per run instead of once per type-aware rule, so a lint is faster with the same findings: this repository's lint took 167 s instead of 200 s and the starter's 16 s instead of 20 s.
- `typeScriptProgram(root, sources)` from `@shivaedev/quality/adapters/typeScriptProgram.ts` is an Effect that needs Quality's `services` Layer from `@shivaedev/quality/adapters/runMain.ts`; build hand-made rule inputs with `typeScript: yield* typeScriptProgram(root, sources)`.

### Fixed

- The `preCommit: "staged"` hook can no longer lose a file edited after staging. It stores the working copy in git's object database and prints the commands that recover it before writing the staged content in place, puts every copy back even when writing the staged content fails part way, puts back the others when one copy cannot be restored and names that one, and keeps symlinks, unstaged mode changes and deletions as they were.

### Breaking

- `appViteConfig` and `appTestConfig` are removed. Add `@shivaedev/build` as a development dependency and import them from `@shivaedev/build/adapters/appViteConfig.ts` and `@shivaedev/build/adapters/appTestConfig.ts`; their arguments are unchanged. An application still on the old operation form passes `{ bundleCheck: false }` as the fourth argument of `appViteConfig` until its browser imports only generated clients.
- `effect/sql-transact` and its module `@shivaedev/quality/rules/effect/sqlTransact.ts` are removed; `transact` and `invalidateOnCommit` still refuse an unowned native outer transaction at runtime. Delete its baseline entries with `quality baseline prune`, and remove any config setting that names it.
- `suppressions/biome-recommended` is removed, together with the modules `@shivaedev/quality/rules/suppressions/biomeRecommended.ts`, `@shivaedev/quality/biome/recommendedRules.ts` and `@shivaedev/quality/adapters/biome/presetConfig.ts`. It only checked Quality's own shipped preset, which Quality's test suite now checks against the installed Biome. Delete its baseline entries with `quality baseline prune`; a config that still names it under `rules` is refused with "no built-in or local rule has this id", so remove that setting.
- A value annotated as `RuleInputs` must now include `typeScript`. Pass the inputs to a configured check without it, where it is optional, or build one with `typeScriptProgram(root, sources)` from `@shivaedev/quality/adapters/typeScriptProgram.ts`.

## 0.76.0 - 2026-11-10

### Changed

- When `quality hooks pre-commit` fails a lint, it repeats the findings after the output of the `typecheck` and `quality:commit` scripts, with each rule's count and its first three files, and the files of stale baseline or registry entries, just above the line that names the failed checks. A reader of the last lines of a failed commit sees what to fix without scrolling back to the lint report.

### Fixed

- `code/unused` accepts the dependencies of a package that ships only its manifest. Such a package exports `./package.json` alone and holds no sources, so the dependencies it installs are what it delivers.

### Breaking

- `pnpmWorkspaceList` and `pnpmWorkspacePatterns` from `imports/pnpmWorkspacePatterns.ts`, `compilePolicy` from `imports/fences/compilePolicy.ts`, `migrateConfig` from `exceptions/migrateConfig.ts` and `migrateBiome` from `exceptions/migrateBiome.ts` now return a `Result` instead of throwing. Read `Result.isFailure(result)` and `result.failure.message` where you caught the thrown error, or pass the result to `Effect.fromResult` inside Effect code. The failures are `PnpmWorkspaceFailure`, `BoundaryFailure` and `MigrationFailure`, and each keeps the message the thrown error had.

## 0.75.0 - 2026-11-08

### Changed

- `appTestConfig` now returns Vitest's `ViteUserConfig` type.

### Fixed

- `effect/service-parameters` accepts an `AtomRegistry` or `AtomRpcClient` parameter of a plain function, which has no Effect environment to yield the handle from, and accepts a tag parameter only handed to `.middleware(tag)` or `Context.pick`. An `Effect.fn` taking a registry and a function that yields a received tag are still reported.
- `effect/failure-honesty` accepts a blanket `catch` in `test-support/` whose handler derives its value from the caught error, which is how story readouts translate failures into domain words. A handler that ignores its error and the same catch outside `test-support/` are still reported.
- `suppressions/no-double-cast` treats writes on a freshly built object as construction: `Object.assign(new X(...), ...)`, and `Object.assign` or `Object.defineProperty` on a local `const` initialised with `new X(...)` that nothing has used before the write. Assigning onto a caller's object is still reported.

### Breaking

- Local rules are Effect-native. `RuleInputs.readText` returns an `Effect` of `string | undefined`, failing with `FilesystemFailure`, and a check returns findings or an `Effect` of findings; a check can no longer return a Promise. Migrate `check: async (inputs) => { const text = await inputs.readText(path); ... }` to `check: (inputs) => Effect.gen(function* () { const text = yield* inputs.readText(path); ... })`.
- `RuleInputs.signal` is removed with Promise checks. An Effect check stops when the run is interrupted; wrap a cancellable Promise API with `Effect.tryPromise({ try: (signal) => ..., catch })`, which receives the abort signal.
- The helpers that read through `readText` return Effects instead of Promises: `readPackageManifest`, `manifestEntry`, `manifestText`, `loadPackageManifests`, `workspacePackages`, `entryPointsOf`, `rootConfig`, `resolvePackage` and `discoverFences`. Replace `await helper(...)` with `yield* helper(...)`. `decodeBaseline`, `decodeLegacyBaseline`, `decodeWith` and the decoders built on it return their `Decoded` value directly, and `globMatcher` returns a `Result` that fails with `GlobFailure` instead of throwing.
- Quality's Vitest DOM environment moved under `adapters/`. Replace `@shivaedev/quality/domEnvironment.config.ts` with `@shivaedev/quality/adapters/domEnvironment.config.ts`.
- Quality's CLI runner bridge moved under `adapters/`. Replace `@shivaedev/quality/cli/runMain.ts` with `@shivaedev/quality/adapters/runMain.ts`.

## 0.74.3 - 2026-11-08

### Changed

- `effect/adapter-imports` accepts value imports of `node:path`, `node:path/posix` and `node:path/win32` in every file, because path functions only compute strings. File-system, process and other Node builtins still need an `adapters/` module.

## 0.74.2 - 2026-11-08

### Fixed

- `effect/adapter-imports` and `effect/boundary` accept a tool config directly in a package's folder, such as `vitest.config.ts`, because the tool loads it from that fixed path; configs deeper in the package stay checked.
- `effect/adapter-imports` accepts `node:process` in entry modules (cli, main and entry files, `runMain` callers and the `import.meta.url` argv guard), so it no longer contradicts Biome's `noProcessGlobal`; other builtins there, and `node:process` elsewhere, stay reported.
- `effect/adapter-imports` accepts Vitest imports in every test and spec, also in packages that list Vitest as a peer; Vitest in shipped source stays reported.
- `code/unused` and `files/named-after-export` treat `.railway/postgres-schedules.ts`, which `@shivaedev/deploy` loads from its default path, as an entry that keeps its name.
- `imports/aliased` accepts relative imports between tool configs directly in a package's folder, which no `#` alias reaches.

## 0.74.1 - 2026-11-08

### Fixed

- `code/unused`: Count declared dependencies named in a Rolldown, esbuild or Bun `external` list as used by the package whose build script bundles them, including lists imported from another module and narrowed with `.filter`. Dependencies that nothing imports or names as external are still reported.

## 0.74.0 - 2026-11-07

### Added

- Add `entries` to `quality.config.ts` for files reached through runtime-built paths.

### Fixed

- `code/unused`: Resolve `import.meta.dirname`, `__dirname` and `fileURLToPath(import.meta.url)` in build and spawn scripts from the repository root, so entries of a workspace package's bundler or child-process script are no longer resolved under a doubled package folder and reported as unused with everything they import.

## 0.73.3 - 2026-11-07

### Fixed

- Bound lint's peak memory by running at most two rules concurrently and releasing cached TypeScript source files after each package in `effect/service-parameters`.

## 0.73.2 - 2026-11-07

### Fixed

- `code/unused`: Follow Rolldown helpers through package import aliases and local config helpers, and resolve `import.meta.dirname` from the file that contains it.
- `effect/service-parameters`: Recognize host callbacks whose property type unions a function with an object hook.
- `effect/service-parameters`: Keep owned service state recognized when imported `Effect.fn` operations pass it through helpers across files.

## 0.73.1 - 2026-11-07

### Changed

- Update `@shivaedev/test-story` from 0.45.3 to 0.45.4.

## 0.73.0 - 2026-11-07

### Added

- Let `files/ascii` select forbidden Unicode code points and ranges, with optional replacement fixes and custom messages.

## 0.72.2 - 2026-11-07

### Changed

- Update `@shivaedev/service` from 0.8.1 to 0.8.2.
- Update `@shivaedev/test-story` from 0.45.2 to 0.45.3.

## 0.72.1 - 2026-11-07

### Fixed

- Follow service initializer state through nested helper calls, including helpers wrapped with `Effect.fn`, while reporting helpers with borrowed callers and exported service parameters.
- Recognize foreign host callbacks in inline plugin objects and class methods implementing foreign interfaces.
- Resolve build entries through Node path `dirname`, including roots derived from `import.meta.dirname` and `fileURLToPath(import.meta.url)`.

## 0.72.0 - 2026-11-07

### Added

- Report an `AGENTS.md` without its sibling `CLAUDE.md` symlink and give the repair command.

## 0.71.0 - 2026-11-07

### Changed

- Print repair and review guidance after every baseline write, with recorded rule counts and rules new since the previous baseline marked for case-by-case review. Report rule misreads to Platform with the file, lines and what Quality needs instead of retaining them as debt. Commit and CI checks still reject unwritten findings.

### Breaking

- Remove `baseline write --first-adoption` and the changed-file `--file` selection. Run `quality baseline write` to record every current finding, including findings in untouched files and with an existing baseline. Use repeated `--rule <id>` options to record only selected rules; remove `--first-adoption` and `--file <path>` from existing commands.

## 0.70.3 - 2026-11-07

### Fixed

- Accept recharts imports in `client/` folders for shadcn charts while continuing to report them in server modules. Prefer shadcn's Chart component (`ChartContainer` and friends) over raw recharts primitives where it covers the case.

## 0.70.2 - 2026-11-07

### Fixed

- Accept operation parameters supplied exclusively by their service's owned initializer state, including the Layer's Scope.
- Accept object method callbacks typed by foreign host signatures.
- Accept foreign resources received through host callbacks and passed between adapter helpers, while retaining findings for environment services.
- Report function parameters whose return type carries a Context.Service.
- Recognize Rolldown build and watch inputs and entries passed through mapped config arrays, preserving reachability and unused-export findings.

## 0.70.1 - 2026-11-07

### Changed

- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/heavy-lock` from 0.11.0 to 0.11.1.
- Update `@shivaedev/service` from 0.8.0 to 0.8.1.
- Update `@shivaedev/skills` from 0.8.0 to 0.8.1.
- Update `@shivaedev/test-story` from 0.45.1 to 0.45.2.

## 0.70.0 - 2026-11-07

### Breaking

- Require package `#` aliases for every own-module import, including same-folder imports and registration subtrees. Replace relative imports with aliases declared in the package.json `imports` map.
- Reject `file:` and `link:` dependencies in published and private packages. Replace them with exact npm versions or `workspace:`/`catalog:` references.

## 0.69.5 - 2026-11-07

### Fixed

- Accept React component props carrying an already-built connection and AtomRegistry while retaining service-parameter findings on ordinary functions.
- Follow constructed foreign resources through adapter acquisition helpers, keeping injected services visible.
- Treat a Layer's own Scope, allocated maps and Ref-backed handles and closures as owned initializer state.
- Accept application-kit Context merges and Layer acquisition under an explicit restart scope while rejecting ambient context capture.
- Recognise private test-composition packages consumed only by tests, test support and package development scripts.
- Follow variable and spread entry lists through invoked local/imported bundler helpers and Effect acquisition callbacks, and recognise conventional dependency-cruiser configs as entries.
- Count tool dependencies resolved through Node's `createRequire(...).resolve(...)` as used.
- Recognise explicit Vitest config and reporter paths and typed foreign adapter plugins as default-export tool contracts.

## 0.69.4 - 2026-11-07

### Fixed

- Keep generated Biome configs in a persistent, content-addressed cache under `node_modules/.cache/quality/biome`, so interrupted or crashed runs leave no stray repository files and parallel runs use independent settings.

## 0.69.3 - 2026-11-06

### Changed

- Update `@shivaedev/test-story` from 0.44.2 to 0.45.0.

## 0.69.2 - 2026-11-06

### Fixed

- Stop the service-parameter type walk at DOM and React library types while still reporting application services passed as parameters.
- Feed Git's ignored paths into Biome's file selection so pre-commit checks in nested worktree projects respect repository-relative excludes.
- Give `noProcessGlobal` and `effect/adapter-imports` consistent advice: use an adapter with explicit imports that exposes Effect values, and `Config` for environment variables.
- Recognise scripts spawned by path and modules referenced only by `vi.mock` as unused-code entry points without rule options.

## 0.69.1 - 2026-11-06

### Changed

- Update `@shivaedev/test-story` from 0.44.1 to 0.44.2.

## 0.69.0 - 2026-11-06

### Added

- Accept nested package names from any trailing folder path with singular or plural segments, private extension-preserving source wildcard exports, and private package-local test import mappings.

### Changed

- Explain that retries need a pacing Schedule and that reconnect loops can use `Schedule.spaced(...)` without a count. Document explicit, reasoned trusted renderer file declarations through the shared exception path.

## 0.68.0 - 2026-11-06

### Added

- Resolve declared Browserslist targets, including Electron renderers, and check Biome's CSS findings against MDN compatibility data. Applications without declared targets retain the shared Baseline policy.

### Fixed

- Classify auth SQL by schema and ownership, preserve domain-event tags in stories, accept event-consuming helpers regardless of their names, retain findings for polling and real Vitest callbacks, and accept conventional authority documents.

### Breaking

- Registry filenames no longer exclude components from checks. Declare unmodified tool-owned files with reasoned `quality.toolOwned` globs in the owning package's manifest; customized components remain checked. Direct inventory integrations replace `inventory/shadcnFiles.ts` with `inventory/toolOwnedFiles.ts`; remove the obsolete `inventory/shadcnAlias.ts` and `inventory/shadcnFolders.ts` imports and declare ownership facts instead. Auth SQL ownership now comes from configured owner table declarations or recognizable inventoried schema declarations; keep that evidence visible instead of relying on conventional table names.

## 0.67.3 - 2026-11-06

### Changed

- Update `@shivaedev/test-story` from 0.44.0 to 0.44.1.

## 0.67.2 - 2026-11-06

### Fixed

- Follow programmatic bundler entries reached through package build scripts when checking unused code and file names, including Electron main and preload adapters.
- Recognize dependency-cruiser tool configs in file naming and the shared Biome default-export policy while keeping ordinary modules subject to both checks.

## 0.67.1 - 2026-11-06

### Fixed

- Distinguish owned service state and adapter resources from captured environment dependencies, check local service plumbing, and accept environments assembled from Layers at composition roots.
- Reuse service analysis across parameter checks to avoid repeated traversal of shared types and declarations.

## 0.67.0 - 2026-11-06

### Fixed

- Classify package-owned `test/` trees beside `src/` and private workspace packages consumed only by tests as development code for dependency, test-import and line-limit checks. Production consumers keep composition packages in the production boundary.
- Recognise package-owned test suites as covering their package's source tree, and allow pure matchers and readers beside specs while keeping setup and action helpers in story kits.

### Breaking

- Name plain-data constants modules in camelCase for words every constant shares, or use `limits.ts` for max/min/limit constants and `defaults.ts` for default constants. Rename single-constant PascalCase files such as `ProfileKey.ts` to `profileKey.ts`; split unrelated constants or group heterogeneous copy in one named record. Rename files whose names came from a private constant or an extra constant beside their one other runtime export to match that export. The same rules apply to test-support kits; computed values, schemas, Layers and functions do not count as constants.
- Direct module imports move from `config/constants.ts` to `config/file.ts` or `config/defaultExtensions.ts`, from `cli/messages.ts` to `cli/usage.ts` or `cli/subcommands.ts`, from `cli/options.ts` to `cli/misplaced.ts`, from `naming/migrationFile.ts` to `naming/isMigrationFile.ts`, and from `rules/suppressions/directives.ts` to `rules/suppressions/in.ts`. Import `MAX_FIX_ROUNDS` from `cli/limits.ts` instead of `cli/fix.ts`.

## 0.66.0 - 2026-11-05

### Breaking

- Import `ImportCompiler` from `@shivaedev/quality/adapters/import-compiler/service.ts` instead of `@shivaedev/quality/adapters/ImportCompiler.ts`. Its methods and single Layer remain the same.
- Replace direct imports of `analyzeGraph`, `analyzeDepartures` and `checkBrowser` from the corresponding `@shivaedev/quality/adapters/imports/` modules with `graph`, `departures` and `browserChecker` from the corresponding `@shivaedev/quality/adapters/import-compiler/` modules. Their spans now match the service operations: `ImportCompiler.graph`, `ImportCompiler.departures` and `ImportCompiler.browserChecker`.
- Enforce the service model in every `defineService` folder. Move declarations to `service.ts`, keep each operation in its own sibling file, and export it with `Effect.fn("Service.operation")`, including operations returned by owned-state factories. Yield dependencies inside operations instead of keeping them in initializer state; keep context runners in `adapters/` or `test-support/`. Existing consumers can review and record retained debt with Quality's first-adoption baseline command for `effect/service-model`, `effect/service-folders` and `effect/context-capture`.

## 0.65.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. The `ambient-runtime` lint rule now points at `SecureRandom` from `effect/crypto`.

## 0.64.0 - 2026-11-05

### Fixed

- Accept supported UI, routing and styling libraries directly in client code while keeping I/O and external-state integrations in adapters.

### Breaking

- `tests/wait-on-events` also reports wall-clock reads and real timer APIs in stories and reachable kits, and accepts no config exceptions. Replace real waits with controlled clock verbs and engine signals; deadlines that only fail an unfinished wait remain allowed.
- The `files/folder-names` rule rejects folders named `internal`, including module, package, content, tool-owned and route folders. Move their files into the parent folder or a folder named after their job.

## 0.63.0 - 2026-11-05

### Added

- Flag direct `Config` and `process.env` reads of `*DATABASE_URL` variables in test-support with `tests/database-url`; use test-sql's `postgresTestUrl` so missing URLs fail in CI.
- Reject runtime packages that publish testing modules or declare test packages as shipped dependencies or peers. Findings name the package and direct helpers into `@shivaedev/test-kits`.

### Fixed

- Report incomplete Knip analysis, including throwing tool configs, as one `code/unused` finding with the tool output while the other rules finish.
- Leave skills-tool managed copies, their Claude links and ownership manifests out of lint, formatting and fixes while continuing to check local skills.
- Resolve Vite asset imports through package exports, accepting the query suffixes declared by `vite/client` while reporting missing assets, private package paths and unsupported suffixes.

### Breaking

- Unit tests now reject Effect runners, Clock and TestClock through runtime import chains, including production helpers and shared `it.effect` adapters. Use plain Vitest `it` and existing pure APIs for pure logic; move Effect behaviour to the package's story kit. Findings name the helper chain and terminal source location.

## 0.62.1 - 2026-11-04

### Fixed

- Accept source-only file-preserving wildcard exports for packages with `"private": true`. Published packages still require source, types and dist mappings, and every package must keep `#test/*` rooted at `./src/test-support/*`.

## 0.62.0 - 2026-11-04

### Added

- Require exact external dependency pins and pnpm catalog references when catalogs are declared, including exact catalog entries.
- Check repository paths in Markdown backticks and require CLAUDE.md links to the sibling AGENTS.md.
- Check services/<name>/service.ts for a single exported defineService declaration.
- Check selected text files for non-ASCII bytes with files/ascii options.files.

### Fixed

- Accept nested package folders when their path below the workspace package root joins with hyphens to the unscoped package name, such as `packages/glass/client` for `@antumbra/glass-client`. Folder-name findings explain both accepted forms.

## 0.61.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

### Fixed

- Recognize the test-kits controller import and its jobs stories when checking story assertions against queue storage; applications and other kits remain checked.

## 0.61.0 - 2026-11-04

### Added

- Declare deliberately non-Effect subsystems with `nonEffectFolders` in Quality config. All `effect/*` rules and Effect-specific Biome plugins are off in those folders and their descendants; other rules and Effect importers remain checked. The declaration applies to the gate and Biome fix passes without adding baseline debt.

### Fixed

- Let `baseline write --first-adoption` record findings from every rule, including rules that permit config exceptions. A repository without a baseline may record all rules at once; policy upgrades with an existing baseline still name explicit rules, and ordinary later writes still require changed file selections.
- Follow story specs' runtime imports into test-support when reporting sleeps, polling, quiet windows, fake timers and `eventually`. Keep product timers and controlled kit clock advances accepted, and explain that a deadline bounds a failure but does not prove completion.

## 0.60.0 - 2026-11-04

### Added

- Recognise TanStack Router's file-routed folders from `tsr.config.json` and literal Vite plugin options. Route file and folder names follow the router without per-file exceptions, including newly added routes; ordinary files and ignored helpers retain naming checks.

### Fixed

- Report raw service acquisition, `story.engine` access and production constructor wiring in story bodies even when traits or kit inputs are used. Keep colocated constructor subjects, native Effect data constructors and SQL handles used only for transaction blocks available.
- Recognise Schema error classes imported from installed `@shivaedev` packages as data in story bodies, while continuing to report production constructors.

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.59.0 - 2026-11-04

### Added

- `appViteConfig` accepts `{ webPort, apiPort }` as its fourth argument. Omitted ports read `VITE_PORT` and `PORT` respectively, falling back to 5173 and 3000.
- `tests/positive-refusals` reports negative-only `toBe` and `toEqual` checks on outcome readouts. Pair them with a positive domain reason or public response on the same outcome in the same story, including an `outcomes` row.
- Report `rpcBoundary` and `rpcBoundaryHandlers` outside modules that build native RPC handlers, keeping service failures typed until the handler edge.
- Enforce service definitions as operation inventories with imported initializers, operations and state factories, including marked generic methods.

### Breaking

- Import `ImportAnalysisFailure` from `@shivaedev/quality/adapters/ImportAnalysisFailure.ts` instead of `@shivaedev/quality/adapters/ImportCompiler.ts`.

## 0.58.0 - 2026-11-04

### Added

- Report native `sql.withTransaction` around repository writes or change announcements with `effect/sql-transact`, directing callers to begin the outer transaction with `transact(effect, { onSqlError })` before the unsupported composition runs. Native read-only and raw SQL transactions remain supported.

### Changed

- Quality fixtures use their own process lock for in-process commands, executable commands and git-hook checks.

### Breaking

- `runQuality` from `testing/adapters/cli.ts` returns an Effect that keeps the caller's clock and lifecycle. Replace `await runQuality(...)` and `Effect.promise(() => runQuality(...))` with `yield* runQuality(...)` inside an Effect. Quality story kits use the controlled test clock.

## 0.57.2 - 2026-11-03

### Fixed

- Read service-id prefixes and package ownership from workspace manifests, including nested consumer packages with their own npm scope.
- Discover service shapes in installed declarations from the consuming repository's package scopes as well as workspace sources.

## 0.57.1 - 2026-11-03

### Changed

- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.
- Update `@shivaedev/test-story` from 0.35.0 to 0.36.0.

## 0.57.0 - 2026-11-03

### Added

- Reports module mocks and replacement spies of owned code outside `adapters/`, and resolvable Layer replacements of concrete owned services.
- Enforce package-prefixed literal service and RPC middleware ids in `packages/*` with `effect/service-ids`. Prefix findings with `@shivaedev/<package>/` and update references to the id.
- Run `.heavy.test` and `.heavy.spec` files by default in a separate, single-worker Vitest group after ordinary tests finish. Use the `heavy` project to select these toolchain tests alone.
- Require change collection and bucket names to use their owner's declarations in Reactivity invalidations and mutations, SQL announcements and change-key encoders. The `boundaries/imported-change-keys` rule reports literal array keys, record keys and typed key collection or field names, while accepting imported declarations and literal record IDs and bucket values.
- `appTestConfig` accepts `connectionBudget`, `connectionsPerWorker` and `maxWorkers` alongside coverage options, so applications can set test concurrency through the shared helper.
- Add `makeRuleStory` under `testing/ruleStory.ts` to seed scoped fixture repositories, check custom rules, run the gate and read findings and reports through Quality's real engine. Use its `qualityInstalled` trait for fixtures that need the installed package.
- Publish the lower-level fixture and command helpers under `testing/adapters/` for existing test kits.
- `tests/queue-readouts` reports jobs-testing `jobs` and `snapshot` storage readouts in application tests and test-support. The jobs package may test its own readouts.
- Report value imports of outside runtime dependencies, peers, optional dependencies and Node builtins outside `adapters/` with `effect/adapter-imports`. Keep type imports, Effect and `@shivaedev` framework packages, workspace modules, `test-support/` kits and React in `client/` folders available. Move integrations into adapters and expose Effect values, or use `import type` when only a type is needed.
- Report tagged error classes that reuse a tag exported by `@shivaedev/errors`, with guidance to import the shared class.
- `manifests/exports-shape` validates declared `#*.ts` and `#test/*` imports against the source and test-support roots. Use `./src/*.ts` directly or the matching source, types and default conditions for `#*.ts`, and `./src/test-support/*` for `#test/*`. Other aliases remain allowed.

### Changed

- Quality recognizes the adapter module paths when checking test declarations and reports the current `it` import in body-normalization diagnostics.

### Fixed

- Explain eager row construction and lazy, ordered readout callbacks in the grouped-outcomes manual-repair diagnostic, including why grouped assertions change failure order.
- Allow pure unit tests to import `BlockList` and `isIP` from `node:net` for in-memory address normalization. Socket and server operations still require stories.

### Breaking

- Enables `tests/adapter-only-fakes` for every repository. Run owned modules and services for real, fake outside systems at `adapters/`, and delete tests that require internal replacements.
- Import analysis composes as Effect through the compiler adapter service. Consumers of `importGraph`, `departures`, `browserGlobals`, `checkFences` and `entryPointFindings` must compose or yield their Effects; `importGraph`, `departures`, `checkFences` and `entryPointFindings` no longer return Promises, and `browserGlobals` no longer returns findings synchronously. Compiler-adapter failures use `ImportAnalysisFailure` in the error channel. Consumers importing `Project`, `projectsFor` or resolution functions must use `adapters/imports/projects.ts` or `adapters/imports/resolve.ts`; the `Endpoint` type moves to `imports/Endpoint.ts`.
- Biome config loading moves from `rules/suppressions/biome/configs.ts` and `rules/suppressions/biome/resolvePackage.ts` to `adapters/biome/configs.ts` and `adapters/biome/resolvePackage.ts`. Import these helpers from their adapter paths. Import `syntaxOf` from `adapters/biome/syntaxOf.ts`; pure syntax helpers remain in `biome/syntax.ts`.
- `rootConfig` and `PRESET` move from `rules/biome.ts` to `adapters/biome/rootConfig.ts`. Import `withExceptionConfig` from `adapters/biome/withExceptionConfig.ts` and `parseConfig` / `relocateConfig` from `adapters/biome/relocateConfig.ts`. Pure exception configuration remains in `biome/exceptionConfig.ts`.
- `withoutEntryPointImports`, `missingBiomeFiles`, `packageLayout`, `packageImports` and `stylesheetImporters` now return Effects. Compose them with `yield*` instead of awaiting them. Pass `{ readText }` to `withoutEntryPointImports` instead of the reader callback. `biomeRecommendedFrom` now takes a callback returning an Effect; wrap Promise-based providers with `Effect.promise`.
- Quality enables `tests/queue-readouts` for every repository. Replace queue counts and job-state assertions with the application's visible results; retain jobs-testing controls and waits to drive workers.

## 0.56.0 - 2026-11-02

### Breaking

- Rule configuration callbacks are strictly typed. Replace heterogeneous `Rule[]` annotations with `RegisteredRule[]`, or use `satisfies readonly RegisteredRule[]` to retain per-rule config inference. Keep each rule's inferred type when configuring it directly, and register local rules with `defineConfig` to validate unknown configuration input.
- Construct local rules with `defineRule`, which supplies the registry callback; migrate handwritten rule objects to this factory.
- Import `StandardSchemaV1`, `StandardResult`, `StandardIssue` and `describeIssue` from `@shivaedev/quality/adapters/standardSchema.ts` instead of `@shivaedev/quality/standardSchema.ts`.

## 0.55.0 - 2026-11-02

### Added

- Report test, suite and story registrations that declare a `retry` option with `tests/global-retries`. Remove local retries so vitest-rerun's global reruns record flakes.

### Changed

- Story kits and the Effect test adapter import native Effect submodules instead of whole barrels. Cookie windows, member windows, React mounting and OTLP decoding load when used; browser RPC imports use dedicated modules.
- App test workers reuse Node's on-disk compilation cache while keeping Vitest's file isolation.

### Fixed

- Interrupting a scan stops its pending manifest reads.
- Report expected filesystem failures from rules as findings. Report unreadable manifests and manifests removed after discovery under `manifests/valid`; keep optional missing-file lookups unchanged.
- Report tsconfig diagnostics as import findings and honor configured module resolution, path aliases and package export conditions, including NodeNext import and require branches.
- Accept local rules that require custom Effect services in `defineConfig`, while preserving their rule IDs and schema input types.
- Refuse empty Biome selections with a Quality repair message for both `quality lint` and `quality fix` on Biome 2.6.3.
- Reject stale Biome lint and assist exceptions during `quality lint`, naming the file/rule pair to remove from the selected Quality config.

### Breaking

- `manifestReader` requires an Effect scope so its reads stop when the owning operation ends. Consumers must create and use the reader within `Effect.scoped`.
- `ImportGraph` includes required `configFindings` metadata. Consumers constructing graphs themselves must supply this array (`configFindings: []` when there are no diagnostics); graphs returned by `importGraph` already include it.

## 0.54.0 - 2026-11-01

### Added

- Enforce `imports/admin-paths`: report admin-only source files outside an `admin/` path and admin files reached by member code, naming the destination folder. Follow production imports within each source tree while allowing registration composition and shared member dependencies.

### Fixed

- Count an entry point's dependency as used when an application's live source imports that piece through it, while keeping unused pieces and abandoned-file imports visible.
- Quality reports HTTP error branches written with `HttpStatus.fromLiteral` outside configured HTTP edges, including comparisons, switch cases and status-list membership.
- GitHub App requests and artifact storage downloads use the shared HTTP status filter while retaining their GitHub error tags and reasons.
- Server OTLP exports use the shared HTTP status filter to reset warning suppression after success and report redacted collector failures.
- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

### Breaking

- Generated apps keep shared declarations outside the admin-only tree. Migrate custom `ReadStatistics` imports from `#admin/ReadStatistics.ts` to `#ReadStatistics.ts`, and custom `AdminNavigation` type imports from `#client/admin/Shell.tsx` to `#client/AdminNavigation.ts`.

## 0.53.1 - 2026-11-01

### Fixed

- Allow specific admin file names such as `inboxRoutes.ts` inside a module's `client/admin/` and `server/admin/` folders without treating the module name as a repeated prefix. File names must still match their exports.
- Allow a module's client or server registration to import its own admin subtree through `./admin/…`. Other relative imports that leave their folder still require aliases.
- Remove untracked repository-root `.merge_file_*` leftovers older than five minutes when the baseline merge driver starts. Preserve the current merge's inputs, tracked files and recent files.

## 0.53.0 - 2026-11-01

### Added

- Rules can validate inventory-dependent configuration through `defineRule`'s `validate` callback before checking files.

### Changed

- Generated starters declare auth ownership with reasoned globs for Quality.

### Fixed

- Accept a file named after its single exported constant in `files/named-after-export`, applying the existing export-name and folder-prefix checks.
- Run `quality lint`, including its Biome checks and pre-commit lint, under the shared heavy-process lock so concurrent local heavy commands wait their turn.
- Enable Biome's `noDelete` as an error while disabling its automatic fix so diagnostics remain visible without rewriting deletion behavior.
- Check story kits in all packages except test-story, test and types, including test-story's development dependencies. Apply story syntax rules to kit declarations in both `.test` and `.spec` files; keep unit and typecheck tests outside those rules.

### Breaking

- Glob options (`toolOwned`, `content`, `edge`, `owners` and `suites`) require `{ glob, reason }` declarations. Replace each string with a declaration explaining its purpose, and remove patterns that match no current inventoried file. Stale declarations fail configuration.
- Lint and baseline commands refuse legacy exception registries. Run `quality exceptions migrate` (or `quality exceptions migrate --from <registry>`) to move entries into config exceptions.
- Remove `isSpec` from `@shivaedev/quality/rules/stories/syntax.ts`. Consumers selecting story files must use `storySources` from `@shivaedev/quality/rules/stories/sources.ts` and run its Effect with the rule inputs; story kit origins determine coverage instead of a `.spec` suffix.

## 0.52.0 - 2026-10-31

### Added

- Baseline entries accept an optional `reason`, preserved when debt is lowered or moved.

### Fixed

- Accept runners in `entry.ts(x)` browser entry modules alongside `main.ts(x)`, including ambient runtime checks.
- Accept calls to throwing helpers defined in `adapters/`, keeping third-party control flow at the adapter boundary.
- Accept wrappers that supply type arguments to imported helpers in `structure/no-barrel`.
- Reject fence demonstrations that name files outside the checked tree, including deleted files, and identify the fence, example and missing path. Replace stale paths with existing checked files; use `external()` for external targets.

### Breaking

- `authColumnDrift` decodes PostgreSQL catalog rows and can fail with `SchemaError`. Callers that restrict its error channel to `SqlError` must also handle `SchemaError`.
- `suppressions/no-double-cast` reports hidden casts outside adapters and test kits: annotated JSON parsing, unchecked reflection bindings, SQL row generics, unchecked identity overloads, Context retagging and writes to readonly or native lifecycle fields. Decode unknown data with `Schema.decodeUnknownEffect` or `SqlSchema`, check implementation return types, and preserve native Context and lifecycle types. Existing repositories can record retained findings during first adoption with a reason.

## 0.51.0 - 2026-10-31

### Added

- Report swallowed failures with `effect/failure-honesty`: forked forever loops piped through `orDie`, conditional retries without `times` or `schedule`, blanket catches returning success, and FileSystem calls wrapped in `option` or `orElseSucceed`. Findings explain typed recovery alternatives. The rule refuses config exceptions; record reviewed existing debt through first adoption.

### Breaking

- Heavy-lock only treats `NotFound` as an absent holder. Acquisition reports other read failures as `HeavyLockError`, preserving the filesystem cause. Consumers of `lockFile.ts`'s `readHolder` must now handle `PlatformError` in the Effect error channel; callers of `acquireHeavyLock` keep handling `HeavyLockError` and should repair an unreadable lock path instead of waiting for acquisition.

## 0.50.0 - 2026-10-31

### Added

- `quality baseline write --first-adoption --rule <id>` records existing debt when a shared rule that refuses config exceptions gains new checks. It may include unchanged files; ordinary baseline writes still require changed `--file` selections. Review the resulting counts and state why retained debt needs a separate migration.
- `test-story` exports `lessThan`, `atMost`, `greaterThan` and `atLeast` from `server/adapters/outcomeMatchers.ts` for numeric bounds, including in nested expected values. Failure diffs show the bound and received value.

### Changed

- The shared story-testing skill teaches ordered lazy outcomes, nested partial expectations and numeric bounds. Quality’s grouped-outcomes diagnostic recommends the ordered callback form.

### Fixed

- Minimal generated apps carry the same existing foundation-registration boundary debt as the full template, so their first commit passes the stricter Quality gate after baseline pruning.
- Recognize client, server and test-support folders in modules grouped one level below `src/modules`, and accept their numbered server migrations like ungrouped modules.

### Breaking

- `effect/boundary` reports synchronous Node filesystem and child-process calls, core `Effect.run*` runners, Promise parameters and callbacks, throwing APIs inside `Effect.sync`, and each call to a helper that throws. Move IO to Effect services, yield computations in the current runtime, and use `Effect.try` with tagged failures for throwing work. Outside-library bridges belong in `adapters/`. Record retained first-adoption debt with `quality baseline write --rule effect/boundary --first-adoption`, then lower it with `quality baseline tighten` as repairs land. Runners remain accepted at entry points, in tool configs and in tests.
- Consumers calling `runtimeOf` or `runtimeDeclarationProblems` from `@shivaedev/quality/imports/runtime.ts` must provide Effect's `FileSystem.FileSystem` service, for example with `NodeFileSystem.layer`. Directory probes now use that service and report filesystem failures as `FilesystemFailure`; only missing directories are treated as absent.
- Consumers constructing `Command` records from `@shivaedev/quality/cli/args.ts` with `_tag: "BaselineWrite"` must set `firstAdoption: false` for ordinary scoped writes, or `true` for an explicit shared-policy upgrade.
- `test-story` outcomes now takes an ordered list of `[label, () => readout(), expected]` rows. Migrate each `label: [readout(), expected]` object entry to a tuple and wrap its readout in a callback. Keep labels natural and put rows in their intended run order. Readouts are built only when their row starts. Expected objects match partially at every depth with native `toMatchObject` semantics; arrays retain length and order. Use a plain `expect(...).toEqual(...)` when exact object equality is required.

## 0.49.0 - 2026-10-31

### Changed

- Generated starters import schedule definitions and the default queue client factory from their defining modules.

### Fixed

- Report ambient runtime workarounds in core code: runners over Clock, Config and Random, unsafe clock reads, cryptographic randomness, performance time, process state and scheduling. Entry points, tool configs, adapters and test-support retain their boundary role for these checks.
- Surface knip's error output and exit code when analysis produces no valid report, and reject exits inconsistent with the report.
- Resolve analysis and tool configuration within the checked checkout, including git worktrees nested in another checkout.
- Count migration-folder modules, shadcn UI imports, CSS imports and custom Vitest configurations as entry points so plain apps retain their used dependencies and test support.
- Generated apps prune their copied baseline after formatting and before the initial commit, so repaired debt cannot block the strict commit gate.
- Generated app guidance shows file-scoped baseline writes and stages new files before recording their debt.
- Failing reports point moved files to baseline pruning instead of suggesting repo-wide debt recording.
- Report exported type aliases of imports, value aliases with `typeof` annotations or local const chains, object facades and unchanged forwarding functions, with repairs naming their defining modules. Keep wrappers that transform inputs, add steps, supply defaults or declare overloads.
- Limit shadcn exclusions to canonical registry filenames inside the configured UI folder, so hand-written neighbors receive source rules and Biome lint, formatting and fixes. Keep skipped components in the unused-code import graph so dependencies they import count as used.

### Breaking

- Repositories upgrading Quality must repair the newly reported ambient access or record existing adoption debt with `quality baseline write --rule biome/plugin`, then lower it as repairs land.
- `createApp` reads secret bytes from Effect's Crypto service. Applications embedding this Effect must provide `Crypto.Crypto`, for example with `NodeServices.layer` or `NodeCrypto.layer` from `@effect/platform-node`. The create-app command already provides it.
- The pg-boss testing-expiration bridge moved from `@shivaedev/jobs/server/internal/testingExpirations.ts` to `@shivaedev/jobs/server/adapters/testingExpirations.ts`. Consumers importing that internal path must import the adapter path instead.
- Recording an existing baseline now requires `--rule <id> --file <path>`, and every selected file must be changed since `HEAD`. Replace repo-wide rule writes with explicit changed paths, repeating `--file` as needed; stage new files first. Direct callers pass selected paths as `writeBaseline`'s fourth argument. Initial adoption without a baseline still records existing debt once. For renames, use `quality baseline prune --against <base>` to carry existing counts.
- Pre-commit rejects staged baseline counts that allow more findings than remain in their files. Run `quality baseline tighten --staged` and stage the resulting baseline changes before committing a repair.
- Quality: the gate now rejects imported second names even when they use type aliases, value annotations, object facades or forwarding functions. Import from the defining module and remove the second name; existing facade debt can be recorded at adoption. Import `USAGE` from `cli/messages.ts` instead of `cli/args.ts`.
- Jobs: import `defaultClientFactory` from `@shivaedev/jobs/server/defaultClientFactory.ts` instead of `server/client.ts`. Import `defineSchedule` from `@shivaedev/jobs/server/defineSchedule.ts` instead of `server/definition.ts`. The removed `server/internal/nativeClient.ts` and `server/internal/scheduleDefinition.ts` exports migrate to those same modules as `defaultClientFactory` and `defineSchedule`. The default factory now exposes its native pg-boss return type; type custom factory mocks against `PgBossClient` or `PgBossClientFactory` from `server/client.ts`.
- React: import `resumeSignal`, `ResumeOptions`, `ResumeSource` and `ResumeWindow` from `@shivaedev/contract/resume.ts`; `@shivaedev/react/resumeSignal.ts` is removed.
- Work Board: import `Identity` from `path/Identity.ts`, view state helpers from `browser/views/state.ts`, `isMarkdown` from `path/isMarkdown.ts`, and `processes` from `server/processOwnership.ts`. The forwarding `server/views/state.ts` and `server/integration/processes.ts` modules are removed. Replace the removed `attention` facade with imports of `managedRequestReceipt` from `server/attention/managedRequestReceipt.ts`, `attentionProjection` from `server/attention/projection.ts`, and `RequestReceipt` from `attention/RequestReceipt.ts`. Replace the removed `publication` facade with direct imports from `server/responses/publicationDirectory.ts`. Import `Changes` from `server/files/changes.ts`, `MarkdownFile` from `server/files/list.ts`, `Snapshot` from `server/search/snapshot.ts`, metadata document/model/diagnostic/parsed types from `integration/metadata.ts`, `InboxProjection` from `browser/views/schema.ts` instead of `AttentionProjection`, `SourceFailure` from `diagnostics/source.ts`, and `WorkspaceOptions` from `server/workspace.ts` instead of the integration facades. Metadata types are also removed from `server/metadata/model.ts` and `server/metadata/parse.ts`; import them from `integration/metadata.ts`.
- Work Fleet: import `WAIT_EXIT`, `WaitState`, `WaitOutcome` and `settled` from `host/waitOutcome.ts` instead of `host/wait.ts`; import `fleetRecords` from `fleetRecords.ts` instead of `operations.ts`.

## 0.48.2 - 2026-10-31

### Fixed

- Limit `react/jsx-conditionals` and its mechanical fix to decisions in returned component JSX. Accept JSX built in a `const` before the return, library callbacks and ternaries between plain string or number literals. Document accepted decisions, attributes, extracted components and list separators.

## 0.48.1 - 2026-10-30

### Fixed

- `code/unused` treats numbered migrations in `src/server/migrations` and `src/modules/<module>/server/migrations` as entry points, because migration runners load them from their directory, so apps no longer baseline every migration as an unused file.

## 0.48.0 - 2026-10-30

### Added

- `quality fix --rule react/jsx-conditionals` extracts safe conditional children before their return and reports remaining findings, including baseline debt. Rule-specific fixes leave other formatting alone. Unsupported rules explain that they need a manual repair; `tests/grouped-outcomes` remains manual because grouping changes evaluation and failure order.
- Document the starter and generated apps' `pnpm baseline write --rule <id>` upgrade path.

### Fixed

- Proxy shared RPC WebSocket upgrades on `/rpc` in `appViteConfig` so development clients receive query results and live updates without a local Vite override.

### Breaking

- The exported CLI `Command` type's `Fix` variant now requires a `rules` array. Callers constructing that variant pass `[]` for the existing formatter or the rule ids for mechanical fixes; `parseCommand` supplies the array automatically.

## 0.47.0 - 2026-10-30

### Fixed

- Run git inventory and generated-folder checks through the shared scoped Effect git runner so cancellation reaches their child processes.
- Return a tagged setup failure with Biome's exit code and output when a failed run supplies no usable report.

### Breaking

- Rename `git` to `run` in `git/command.ts`; change imports and calls to `run`. Remove the `Git` type alias. Use `ChildProcessSpawner.ChildProcessSpawner` from `effect/process` for service requirements.
- Move `runBiome` and `BiomeRun` from `biome/run.ts` to `adapters/biome/run.ts`; change imports to that path.
- Inventory path functions and `withoutGenerated` now return Effects instead of Promises. Compose them in Effect and provide `ChildProcessSpawner` alongside `FileSystem` for inventory collection, walking, manifest sorting and snapshots.

## 0.46.0 - 2026-10-30

### Added

- Export every Quality module through its file path, including the DOM environment, unit I/O guard, tooling classifier, bundle-input analysis, shadcn inventory helpers and migration-file naming helpers.

### Changed

- `tests/domain-outcomes`, `tests/grouped-outcomes` and `tests/wait-on-events` now read every story file, whatever its suffix, so a story named after its module such as `pane.dom.test.ts` follows the same rules as a `.spec.ts`. Type tests, unit tests and `test-support` files stay out of scope. Repair the new findings, or record them with `quality baseline write --rule <rule>` for each of the three rules.

### Fixed

- Keep plain option objects such as `RequestInit`, including options nested inside Vitest types, out of service-parameter findings when an Effect service uses the same type. Service keys, callable services and method-bearing service implementations remain checked.
- Decode package manifests once per scan through a shared Schema, report an invalid manifest once with its path before dependent checks run, and surface read failures instead of treating them as missing files.
- Decode Quality configuration, baselines, registries and declarations directly with Effect Schema.
- Rule checks retain the caller's services and interruption instead of starting independent runtimes. The deprecation check reads configuration through the supplied file system and fails when a discovered configuration cannot be read.
- Read the CI test-output policy while building its Effect Layer, keeping the synchronous Vitest configuration bridge in an adapter.
- Keep the shared Vitest configuration loadable with both bundled and native config loaders.
- Scoped Biome configs preserve malformed VCS settings so the native tool reports them instead of applying defaults.
- Interrupting rules stops Biome and knip child processes and removes their scoped temporary configs before the run ends.
- A crashing rule prints its id and original stack through `Cause.pretty`. Setup failures retain their original cause as a non-enumerable property.

### Breaking

- Invalid manifest fields now fail `manifests/valid`; correct malformed JSON and manifest field types before running lint or fix. Optional files are absent only for `NotFound`; repair unreadable paths instead of relying on them being ignored.
- `sortManifests` reports invalid data as `ManifestFailure`; handle that tag or repair the manifest before sorting.
- `decodeWith` accepts an Effect Schema instead of a Standard Schema; pass the original Effect Schema. Rule option schemas still use Standard Schema.
- `runtimeOf` and `runtimeDeclarationProblems` return Effects; yield their results in Effect programs. `sortingOf` expects validated JSON; validate a manifest through the shared inventory before sorting. `Inventory` includes `manifestFiles`; provide the repository's manifest paths when constructing an inventory.
- `manifests/exports-shape` rejects null export entries. Remove those entries so callers can import modules through the file-preserving wildcard; record existing blocks in the baseline while adopting the rule.
- `docs/references` reports null-blocked module paths as unavailable modules instead of private APIs, and `documentedModule` returns `kind: "missing"` for them. Handle `"missing"` instead of `"private"` when using that result, and remove the export blocks before documenting those paths.
- Import `testProjects` and `TestProjectsOptions` from `@shivaedev/quality/adapters/testProjects.ts` instead of `@shivaedev/quality/testProjects.ts`. The Vitest configuration entry point now lives with its adapter; no alias remains at the old path.
- Direct callers of the configured `suppressions/no-ignore-deprecations` check must provide Effect's `FileSystem` service. The Quality CLI already supplies it; custom runners can provide `NodeFileSystem.layer` at their entry point.
- Configured rules now return an Effect. Use `yield* configured.check(inputs)` and provide the services required by the check at your application's boundary; raw `Rule.configure` implementations must return an Effect check. `defineRule` still accepts synchronous and Promise checks, now also accepts Effect checks, and supplies `context.signal` for cancellable Promise work.
- `runBiome`, `biomeReport`, `recommendedRules`, `runKnip` and `withExceptionConfig` now return Effects. Compose them with `yield*` instead of awaiting them; supply the filesystem and child-process services, and scope `withExceptionConfig` and its Effect callback. Engine scans and CLI commands that run rules require both services too.
- Rule crashes are defects rather than `SetupFailure` values. Handle expected setup failures in the error channel and use Effect cause handling for rule defects.

## 0.45.0 - 2026-10-30

### Added

- `quality ci --coverage` collects V8 coverage and JUnit from the gate's single test run into `coverage/lcov.info` and `coverage/junit.xml`, including failed tests. Quality provides the V8 coverage dependency, and `appTestConfig` accepts native coverage options through its second argument.
- `@shivaedev/quality` accepts extra host proxy paths as the third argument to `appViteConfig`, beside `/api/auth` and `/rpc`, so applications can exercise their host routes through Vite during development.
- Quality accepts app migrations referencing the auth user id with `ON DELETE CASCADE` or `ON DELETE SET NULL`, while keeping auth reads and writes behind identity.
- Identity exports `userReference` from `server/better-auth/userReference.ts` so app migrations share the user table and id column names.
- Starter notes use a `user_id` foreign key with cascading deletion. A numbered migration renames the existing ownership column and adds the constraint for existing apps.

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.
- Recognize ambient runtime modules in their declaring TypeScript project when checking missing package dependencies, including generated JavaScript clients. Undeclared dependencies and declarations outside that project still fail.
- The `story-testing` skill covers how a story reads: one name per actor, actions that name their change, a proven before state, domain outcomes, a separated action, a true title, `outcomes` for several checks, explained setup, one behaviour per story, stories only for plausible regressions, and settling on events. It now applies to package stories as well as app stories.
- Generated apps record the starter's existing findings for the new story rules in their baseline.
- Quality applies Biome’s test-title check only to `*.test.*`, `*.spec.*` and `test-support/` files, so ordinary helpers named `describe`, `it` or `test` do not receive test-title findings.
- Quality and starter guidance explain that a `CreateSpace` component in `spaces/client/` is named `Create.tsx`, keeping the full export name without repeating a folder in the file name.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.
- Leave pnpm-generated lockfiles out of Biome checks and fixes so dependency updates retain pnpm's YAML format. Hand-written YAML remains checked and formatted.

### Breaking

- Specs get new findings from three story rules. `tests/domain-outcomes` reports Effect `Exit`, `Cause` and `Result` uses, `_tag` reads and `"Success"` or `"Failure"` tagged literals: return the outcome in the domain's words from a kit verb or readout. `tests/grouped-outcomes` reports consecutive `expect(yield* …)` checks: write them as rows of one `outcomes` call from `@shivaedev/test-story/server/outcomes.ts`. `tests/wait-on-events` reports sleeps, timers, `eventually`, Vitest fake timers and `TestClock` adjustments: settle on the engine's own signal, and advance the clock in a kit verb named for the time that passes. Record existing findings with `quality baseline write --rule tests/domain-outcomes --rule tests/grouped-outcomes --rule tests/wait-on-events`.

## 0.44.1 - 2026-10-29

### Changed

- The Biome preset targets Biome 2.6.
- Generated apps format installed files before their initial commit.

### Fixed

- Resolve package script file arguments relative to their declaring manifest across workspaces, keeping shared scripts and their imports out of unused-code debt.

## 0.44.0 - 2026-10-29

### Added

- `docs/documentedImports.ts` exports `documentedImports`, which reads the workspace modules and named imports a Markdown document references from its code blocks, inline module paths, `name` from `module` phrases and a package README's API rows, with the line of each.
- Report unused files, exports and package dependencies, and missing dependencies with the knip-backed `code/unused` rule. Package exports, binaries, scripts, tests, stories and test support supply entry points without a knip config. Run `quality baseline write --rule code/unused` to record existing findings, then remove debt and run `quality baseline tighten` as you repair it.

### Fixed

- Keep the minimal generated app on the unused-code gate with its own baseline of existing template debt.

### Breaking

- Repositories get new findings from `docs/references` for Markdown links, heading anchors, links into the repository's own GitHub tree, relative links that leave a published package's README, and documented workspace modules or named imports that do not resolve. Fix the reference, or record existing findings with `quality baseline write --rule docs/references`.
- Repositories get new findings from `docs/unversioned-installs` for a version after a package name in a Markdown install command. Name the package alone, or record existing findings with `quality baseline write --rule docs/unversioned-installs`.
- `linesOf` moves from `inventory/collect.ts` to `inventory/linesOf.ts`: change the import path.
- `builtinName` and `packageNameOf` move from `imports/resolve.ts` to `imports/packageName.ts`: change the import path.

## 0.43.0 - 2026-10-28

### Added

- The application host provides Effect's native Crypto service during preflight and deferred construction as well as in application handlers, so commands can generate secure invite codes without ambient randomness.
- Story kits provide native TestCrypto with a fresh seed of 0 for each story, making generated invite codes reproducible. The application’s @effect/platform-node peer supplies its digest implementation.
- Ambient-randomness findings name Effect's Crypto service for secure values and Random for non-secure values.

### Changed

- Keep Biome's `useIncludes` findings while disabling its automatic fix, so formatting leaves `indexOf` comparisons for developers to change by hand.

### Fixed

- Enforce declared query read policies at the hosted RPC handler boundary, including contracts without identity middleware, whose viewer is anonymous. Query RPC error schemas include `QueryReadDenied` so native clients receive typed refusals before handlers run.
- Keep collection methods and untyped schema internals from making data parameters appear to carry callable services. Direct service implementations, nested dependency fields and service arrays remain subject to `effect/service-parameters`.
- Pure unit tests can import `effect/http/HttpStatus` without being reported as network I/O; HTTP client imports still require a story.
- Recognize service implementation parameters by their declared service shape instead of incidental assignability to a discovered service. Ordinary atoms, schemas, records and tuples no longer count as services; service tags, class instances, implementation shapes and non-empty Contexts remain checked.

### Breaking

- Enforce `effect/boundary` across source, tooling and specs: async, await, new Promise, .then, try and throw belong only in `adapters/` and `test-support/` folders at any depth. Use Effect and tagged failures elsewhere. The fixed `adapters/` convention bridges outside libraries to Effect values without consumer configuration.
- Enforce `effect/service-parameters`: exported functions and public methods read services from Effect's environment, including aliased and wrapped implementation shapes. Effect and Stream requirements, service implementation methods and Layer constructors are accepted; only `test-support/` is exempt. Adapters still follow this rule and ambient runtime bans. Both rules refuse config exceptions and inline suppressions. Consumers adopting the upgrade record existing debt with `quality baseline write --rule effect/boundary` and `quality baseline write --rule effect/service-parameters`.
- Apps get new findings from `react/jsx-conditionals` for `&&` and ternaries in JSX children. Decide before the JSX with early returns or a precomputed variable, or extract a component that returns `null`; inside `.map`, extract an item component. Attribute values remain accepted. Record existing findings with `quality baseline write --rule react/jsx-conditionals`. The shared Biome preset turns off `noLeakedRender`, whose ternary repair is also reported by the new rule.
- Move key imports from `@shivaedev/contract/keys.ts` to `@shivaedev/changes/keys.ts`. Declare bucket fields with `collection(name, idSchema, fields)` and publish affected buckets alongside record keys.
- Replace collection policy maps, `mergeReadPolicies`, `ReadPolicy` and `ReadPolicyMemoWindow` with each query's `readPolicy(payload, viewer)`. Declare the same query's live scope with `reads(payload, viewer)`. Bound query atoms and subscriptions refuse missing policies with a declaration error; one-off query `run` calls remain available. Denied queries refuse the entire subscription. Server adapters replace `QueryReads` and `ChangesReads` with `QueryDefinition` and `ChangesQueries`. Custom middleware calls `authorizeReads(effect, request, viewer)` and declares `MissingReadPolicy` and `QueryReadDenied` errors.
- Custom subscription adapters yield `ChangesQueries.resolve(references)`, call `querySubscription(requests, viewer)` and pass the authorized result to `makeLiveServer.subscribe(subscription, context)`. Metadata values expose `QueryDefinition.definition` and `CommandInvalidation.invalidates` instead of bare definitions and callbacks. Yield the Effect returned by `queryKeys(queries, references)` when projecting keys for a custom stream. `resolveChanges` supplies the authorized subscription in hosted applications. Changed hints can carry query positions so bindings can rerun session-scoped reads without deriving session scopes in the browser.
- Remove `appHost`'s `readPolicy` option and module policy registration. Session and permission middleware apply query policies using the current session viewer. Handle the new typed policy errors in native clients, including `QueryReadDenied` on query RPCs without identity middleware; widen explicit query error annotations accordingly.
- Replace `sessionCommandChanges` with `commandChanges` for custom session middleware. Command invalidation callbacks can receive the session viewer as their third argument. Announce viewer buckets there; background writers must explicitly publish those bucket keys after commit.
- Built-in admin queries declare their permission policies alongside their schemas and read scopes. Consumers keep supplying the existing session and permission middleware layers.
- Local Work Board and Fleet queries declare their existing loopback read access explicitly so their generated live subscriptions remain available.
- Bare HTTP status literals in tests are now reported by `tests/named-values`. Import `HttpStatus` from `effect/http/HttpStatus` and write `HttpStatus.fromLiteral("NotFound")` instead of `404`. Subjects named `status` or `code` no longer exempt numeric assertions; process `exitCode` literals remain accepted.

## 0.42.0 - 2026-10-27

### Added

- A package whose code all runs in one runtime declares it in its manifest with `"quality": { "runtime": "server" }` or `"client"`. `imports/runtime` then treats every source file as that runtime without `src/server/` or `src/client/` folders, and reports a declaration beside runtime folders or an unknown value on the manifest.
- `manifests/exports-shape` accepts a package without modules, such as a dependency shell, whose exports hold only exact assets like `./package.json`.
- Applications, packages that depend on `@shivaedev/platform`, import the pieces their entry points bring by their own names: `imports/manifest` and the `biome` rule's undeclared-dependency check accept a piece that `@shivaedev/platform` brings for any code or `@shivaedev/test-story` brings for test code, and a private package missing that entry point is told which one to add.
- `manifests/application` asks an application for `publicHoistPattern: ["@shivaedev/*"]` in its nearest `pnpm-workspace.yaml` and rejects a dependency entry beside the entry point that already brings it.

### Changed

- `@shivaedev/quality/tsconfig/package.json` resolves modules as `NodeNext`, so package builds emit declarations whose relative imports name resolvable files. Remove per-package `module` and `moduleResolution` overrides from build configs; type-checking through `tsconfig/base.json` is unchanged.
- `appTestConfig` inlines every `@shivaedev` package for the test server instead of `@shivaedev/platform` alone, because an application now imports each framework piece by its own name.

## 0.41.1 - 2026-10-26

### Changed

- Treat `test`, `tests` and `spec` as test folders only when their directly contained checked files are all tests or test support, allowing colocated specs in product folders that also contain source. `__tests__` remains a test folder everywhere.

## 0.41.0 - 2026-10-26

### Added

- Generated apps include app-owned admin navigation, Jobs health, counts, failed and dead-lettered lists, job detail, and an example note-statistics page on the existing protected RPC transport. Jobs views accept retry actions from explicitly retry-enabled registrations and retain the default read-only registration.

### Breaking

- `@shivaedev/create-app`'s starter no longer serves the pg-boss dashboard at `/admin/jobs`; the app-owned admin Jobs views replace it. Existing apps must remove `readOnlyDashboard.ts`, `readOnlyDashboardWorker.ts`, `checkDashboardVersion.ts` and `jobDashboard.ts`, remove the `@pg-boss/dashboard` dependency and catalog pin, and register the admin pages and their handlers on the existing `/rpc` host. Keep admin account provisioning through `admin:create`, `admin.ts` and `createAdmin.ts`.
- `@shivaedev/quality`'s `appViteConfig` leaves `/admin/jobs` on the client router. Apps that still host a server dashboard at that path must add their own Vite `server.proxy` entry for `/admin/jobs` targeting the app host.

## 0.40.0 - 2026-10-25

### Changed

- `tests/named-values` now reports a spec-local numeric const that only feeds `toBe` or `toHaveLength`. Consumers should assert the observed items or derive the value from the story's inputs.

## 0.39.2 - 2026-10-25

### Changed

- Each mounted host owns its in-memory rate-limit buckets and releases them with its scope.
- Starter stories import the application host without resetting modules.
- Application test configuration no longer inlines Better Auth for module resets.

## 0.39.1 - 2026-10-25

### Fixed

- Recognise Xcode bundles and asset catalogs, Swift Package Manager source targets and Android source sets and resources in file and folder naming checks, so Capacitor-generated native shells pass without consumer configuration while authored names remain checked.

## 0.39.0 - 2026-10-25

### Changed

- `tests/named-values` now accepts zero and status or exit codes.
- Generated apps' stories assert observed items instead of numeric aliases.

## 0.38.0 - 2026-10-25

### Added

- Run `.unit` test and spec files in a default `pure` Node project whose runtime guard rejects file-system, network, process, worker and `fetch` calls, including I/O hidden in dependencies. Errors name the unit file and call. Ordinary Node files remain in `unit`, and `--project slow` keeps selecting slow tests alone.

### Changed

- Use sort-package-json 4.1.0 for package manifest sorting.

### Fixed

- Skip untracked files ignored through git's `info/exclude` or `core.excludesFile` during directory discovery, including in linked worktrees, while continuing to check tracked files.
- `tests/no-expect-in-support` no longer reports test files that a nested Vitest run executes: unimported test-support files that register tests at module top level.

## 0.37.0 - 2026-10-25

### Added

- `tests/story-engine` reports kit stories without traits that never reference their verbs, story or test context. Drive the engine through a kit verb or trait, or move pure code to a `.unit.test.ts` file that reaches no engine and mocks nothing.

## 0.36.3 - 2026-10-25

### Fixed

- Recognize story kits returned by local or imported factory functions, including kits extended through object spreads, while still reporting plain test registrations beside them.

## 0.36.2 - 2026-10-25

### Fixed

- Stop `tests/story-specs` from reporting inline trait calls inside a story kit registration as plain tests. Plain `it` and `test` registrations still report.

## 0.36.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.36.0 - 2026-10-25

### Breaking

- `imports/fences/dsl.ts` moves to `imports/fence.ts`: change the import path in every `quality.fences.config.ts` and other fence importer.
- `cli/migrate.ts` moves to `cli/migrateBaseline.ts`: change the import path for `migrateBaseline`.
- `config/file.ts` moves to `config/constants.ts`: change the import path for `CONFIG_FILE`, which now shares the topic module with `DEFAULT_EXTENSIONS`.
- `imports/components.ts` moves to `imports/cyclicComponents.ts`: change the import path for `cyclicComponents`.
- `imports/fences/policy.ts` moves to `imports/fences/compilePolicy.ts`: change the import path for `compilePolicy`.
- `imports/generated.ts` moves to `imports/withoutGenerated.ts`: change the import path for `withoutGenerated`.
- `imports/glob.ts` moves to `imports/globMatcher.ts`: change the import path for `globMatcher`.
- `imports/paths.ts` moves to `imports/shortestPath.ts`: change the import path for `shortestPath`.
- `report/stale.ts` moves to `report/staleSections.ts`: change the import path for `staleSections`.
- `rules/suppressions/biome/resolve.ts` moves to `rules/suppressions/biome/resolvePackage.ts`: change the import path for `resolvePackage`.
- `rules/syntax.ts` moves to `rules/parse.ts`: change the import path for `parse`.

## 0.35.0 - 2026-10-25

### Added

- Quality provides a React application TypeScript preset, shared Vite and Vitest configuration helpers, application hook setup, and the shared application CI command.
- Platform provides configured local database preparation and a development runner for the server, worker and Vite processes.

### Changed

- Generated apps reference their packages’ foundation configuration and helpers so dependency updates carry shared fixes into existing apps.

## 0.34.0 - 2026-10-24

### Added

- Quality recognizes client, server and numbered migration folders inside application modules, preserving their runtime boundaries.

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.
- New apps get the notes example as one removable module and fresh migrations. Apps already generated are unaffected.

### Fixed

- Generated apps install the queue schema before publishing application migrations, so workers started before deployment wait for all required schema work.

## 0.33.2 - 2026-10-24

### Changed

- Align published dependency and peer pins and the generated starter with React and React DOM 19.3.1, TanStack Router 1.170.45, Better Auth 1.7.10, happy-dom 21.0.3 and Vitest 5.0.5. The starter also uses pg-boss dashboard 1.12.1.

## 0.33.1 - 2026-10-21

### Changed

- The Biome preset lets numbered migration files in `src/server/migrations/`, including in nested apps, default-export their migration Effect, so applications drop their `noDefaultExport` exception for Effect's migration loader. Other files still may not default-export.

## 0.33.0 - 2026-10-21

### Breaking

- Remove the `tests/support-imports` rule and its module allowlist. Delete the `tests/support-imports` block from your quality config; configs that still name it fail validation. Story kits may import any workspace module; how tests use those modules belongs to testing guidance and review.

## 0.32.1 - 2026-10-21

### Changed

- Let story kits import any workspace package's exported modules through package names or aliases without listing them in `tests/support-imports.options.modules`. Keep the allowlist for additional internal modules; packages without exports retain their existing boundary.

### Fixed

- Keep all global Git hooks running after `quality hooks install`, including hooks added later, and prevent recursive pre-commit chaining. Report installations that hide global hooks with a reinstall repair hint; uninstall leaves global hooks in effect.

## 0.32.0 - 2026-10-19

### Changed

- Store baseline debt in package shards and a root `quality-baseline.jsonl`, remove empty shards, and keep tighten, prune and lint on the same records. Migrate a single-file baseline with `quality baseline migrate --from quality/baseline.jsonl`.
- Merge baseline entries by path and rule: removals win, retained counts take the minimum and additions from both sides survive. Configure the checkout with `quality baseline install-driver` and register `merge=quality-baseline` for shard files in `.gitattributes`. The source exports are `mergeBaseline(base, ours, theirs)` in `baseline/merge.ts`, `installDriver(cwd, launch)` in `baseline/installDriver.ts`, and `SHARD_NAME`, `Shard`, `shardOf(file, rootFile)`, `shardPaths(config)` and `saveShards(config, before, entries)` in `baseline/shards.ts`.

### Breaking

- `BaselineFile` from `engine/baselineFile.ts` exposes `files: ReadonlyMap<string, Shard>` instead of a single `raw` string. Read each shard's `raw` and `entries` from `files`; the combined `entries` field remains available.

## 0.31.1 - 2026-10-19

### Fixed

- Resolve DOM globals by scope when checking unit tests and their test-support fixtures, so local variables, parameters and destructured bindings named `document` pass while global DOM access is still reported.

## 0.31.0 - 2026-10-19

### Added

- A pure function with no engine behind it gets a plain test in a unit test file, declared with the `unit` modifier: `parse.unit.test.ts` beside `parse.ts`, or `<behaviour>.unit.spec.ts`. `tests/story-specs` accepts plain Vitest tests there and still rejects them in every other test file, so the default answer stays a story.
- `tests/story-specs` rejects a `.unit` file that reaches an engine, directly or through what it imports: Node's file, network, process and worker modules, database clients, HTTP, socket and DOM libraries, and the story runners. It follows runtime imports through Quality's import graph, ignores type-only imports, and names the reached engine and the import chain. When the module under test reaches the engine, the finding asks you to split that module so its pure code can be tested alone.
- `tests/story-specs` also rejects mocking (`vi.mock`, `vi.spyOn`, `vi.fn`, env and global stubs, fake timers), providing services (`Effect.provide*`, `Layer`, `ManagedRuntime`, `it.layer`) and DOM use in a `.unit` file and in the test-support fixtures it imports. Running an Effect that needs nothing, with `Effect.runSync` or `it.effect`, stays allowed.
- `tests/follow` and `tests/colocated` accept `unit` as a test modifier beside `dom`, `slow` and `typecheck`, keep it in the names they suggest, and reject `.unit.dom` because a unit test runs without the DOM. `testProjects()` runs `.unit` files in the Node project. `ENVIRONMENTS` from `naming/testName.ts` now includes `"unit"`.
- Every `tests/story-specs` finding names both repairs: drive the engine through the package's story kit, or, when the code under test is pure, move the test to a `.unit` file.
- To adopt it, rename each baselined plain test of pure code to `<name>.unit.test.ts` (or `.unit.spec.ts`), run `quality lint` to confirm it reaches no engine and mocks nothing, then run `quality baseline tighten` so its `tests/story-specs` entry leaves the baseline and other entries move with the file. Replace a `tests/story-specs` exception kept for pure tests with the same rename.

## 0.30.0 - 2026-10-19

### Added

- Quality's `manifests/exports-shape` rule checks exports at the package root and in workspace members by default. Modules use one file-preserving TypeScript wildcard with matching source, types and runtime targets; root entries, exact non-code assets, package metadata and null blocks are allowed.

### Breaking

- Quality's Biome preset moves from `@shivaedev/quality/biome` to `@shivaedev/quality/biome/preset.json`. Change the `extends` entry in your Biome config to the new path; the old alias is removed. TypeScript preset paths are unchanged.
- `@shivaedev/effect-pg-boss`, `@shivaedev/effect-test-sql`, `@shivaedev/local-postgres` and `@shivaedev/test-story` expose server modules at their file paths. Add `/server/` after the package name in imports, for example `@shivaedev/test-story/server/storyKit.ts`. The shortened paths are removed; internal server modules remain blocked.
- Work Board moves `@shivaedev/work-board/client/client.ts` to `@shivaedev/work-board/browserClient.ts`; change browser-client imports to that file path. `@shivaedev/work-board/client/document/View.ts` is removed: consume document queries with your own renderer, or use the bundled Board browser UI. The client bundle stays private and the old export overrides are removed.

## 0.29.1 - 2026-10-19

### Fixed

- Lint, fix and the pre-commit hook run Biome over every file of a linked worktree inside a `.worktrees` folder. The preset and the generated exception config exclude only the `.worktrees` folder at the root, because Biome also matched `!**/.worktrees` against the folders above the root and checked no file there.
- A Biome run that exits with a failure but reports no error finding, such as one whose config leaves no file to check, fails lint and fix with Biome's message instead of passing.

## 0.29.0 - 2026-10-19

### Breaking

- `toolOwned` in `files/named-after-export` and `files/other-names` now extends the default tool-owned paths instead of replacing them. Remove copied defaults from your configured lists and keep only repository-specific additions.

## 0.28.2 - 2026-10-19

### Changed

- `testProjects()` sizes workers from a connection budget instead of CPU capacity. Set `connectionBudget` and `connectionsPerWorker` to match the repository's PostgreSQL usage, or set `maxWorkers` to override the calculation.

## 0.28.1 - 2026-10-19

### Fixed

- Exclude `.worktrees` directories from all Vitest projects, repository discovery and Biome checks so worktree copies are not tested or linted from the parent checkout.

## 0.28.0 - 2026-10-18

### Added

- Enforce story boundaries: queue and Better Auth SQL ownership, expectations outside test-support, helpers outside specs, an allowlist of public modules for test-support, HTTP error translation at named edge modules, named numeric expectations and stories independent of implementation caps. Configure `boundaries/auth-sql.options.owners`, `boundaries/http-status.options.edge` and `tests/support-imports.options.modules` with repository paths or glob patterns.

## 0.27.1 - 2026-10-18

### Changed

- Treat the UI folder named by each app's `components.json` as shadcn-owned by default. Quality's source rules and Biome lint, formatting and fixes skip that folder without app-specific exceptions; TypeScript's inputs stay unchanged.
- Treat numbered `NNNN_snake_case.ts` files directly in `src/server/migrations` as tool-owned in naming checks, including in nested apps, without app configuration. Other files and folders under `migrations` remain checked.

### Fixed

- Install a repository-local hooks path so Quality checks commits even with a global `core.hooksPath`, including paths supplied by `include` or `includeIf`. Chain executable global pre-commit hooks, block commits when either hook fails, and report inactive Quality hooks with `quality hooks status`, without changing global or system Git configuration.

## 0.27.0 - 2026-10-18

### Added

- `testProjects()` selects test-story's DOM environment for DOM tests and specs, preserving Node host constructors alongside the happy-dom window without a project remap.
- `testProjects({ coverage: true })` enables V8 coverage for selected projects, including unvisited source files and excluding tests and fixtures. The exported `TestProjectsOptions` type also accepts native Vitest coverage options through `coverage` to customize the report.

### Breaking

- DOM projects use test-story's environment instead of plain happy-dom. Install `@shivaedev/test-story` alongside `happy-dom`, and target the DOM window when stubbing browser APIs. Storage fixtures should bind global storage reads to `window.localStorage`; the Node host and DOM window keep separate constructors.

## 0.26.0 - 2026-10-18

### Added

- `cli/messages.ts` exports `SUBCOMMANDS: Readonly<Record<string, string>>`, the usage hints for commands with subcommands.

### Changed

- `testProjects()` sets `silent: "passed-only"` outside CI and `silent: false` in CI, while leaving reporter selection to Vitest.
- Stale `adopt` and `preCommit` configuration keys and the `quality adopt` command now fail with the general unknown-key and unknown-command errors.

## 0.25.0 - 2026-10-18

### Added

- `manifests/source-first` reports a `package.json` `exports` or `imports` condition block that lists the `source` condition after another condition, because TypeScript then reads built declarations instead of the sources once they exist.

### Breaking

- Modules are named in camelCase or after their export: `standard-schema.ts` becomes `standardSchema.ts`, `cli/run-main.ts` becomes `cli/runMain.ts`, `engine/baseline-file.ts` becomes `engine/baselineFile.ts`, `engine/run-rules.ts` becomes `engine/runRules.ts`, `imports/pnpm-workspace.ts` becomes `imports/pnpmWorkspacePatterns.ts`, `inventory/ignore-scope.ts` becomes `inventory/ignoreScope.ts`, `rules/built-in.ts` becomes `rules/builtIn.ts`, `rules/manifests-sorted.ts` becomes `rules/manifestsSorted.ts`, `rules/max-lines.ts` becomes `rules/maxLines.ts`, `rules/comments/pattern-rule.ts` becomes `rules/comments/definePattern.ts`, the comment rules `rules/comments/max-per-file.ts`, `no-banner.ts`, `no-environment-pragma.ts`, `no-jsdoc.ts`, `no-line-reference.ts`, `no-pr-reference.ts` and `no-todo.ts` become `maxPerFile.ts`, `noBanner.ts`, `noEnvironmentPragma.ts`, `noJsdoc.ts`, `noLineReference.ts`, `noPrReference.ts` and `noTodo.ts`, and the suppression rules `rules/suppressions/biome-overrides.ts`, `no-double-cast.ts`, `no-inline.ts` and `stylesheet-comments.ts` become `biomeOverrides.ts`, `noDoubleCast.ts`, `noInline.ts` and `stylesheetComments.ts`. Rule ids are unchanged.
- Remove `quality lint --warnings`; `Level` and `ActiveLevel` are `"error"` only. Remove `Outcome.warnings`, `ReportContext.warnings` and the `WarningDetail` export. The `lint` function takes only `cwd` and `config`.

## 0.24.0 - 2026-10-18

### Added

- Enforce `tests/story-specs`: test files declare tests through a kit built with `@shivaedev/test-story`'s `storyKit`. Plain registrations, including destructured Vitest bindings, remain findings alongside stories. Typecheck tests, test-story and its transitive workspace dependencies are exempt; existing plain tests can be recorded in the baseline.
- Export `storySpecs` and its matching helpers `storyOrigins`, `storyPrerequisites` and `storyProgram` from their `rules/stories/*.ts` modules.

## 0.23.0 - 2026-10-17

### Added

- Built-in `nesting/max-depth` reports lines indented with eight or more tabs, except in declaration files. Built-in `structure/no-barrel` rejects `index.ts` and `index.tsx` modules, including those that define their own exports. Both run at error with no options. The existing wildcard export exposes the rules as `maxDepth` from `rules/maxDepth.ts` and `noBarrel` from `rules/noBarrel.ts`.

## 0.22.0 - 2026-10-16

### Added

- Declare permanent exceptions once in `QualityConfig.exceptions` as `{ files, rules, reason, subject? }`. One declaration covers Quality rules and individual `biome/lint/<group>/<rule>` or `biome/assist/<group>/<action>` rules. Quality merges the Biome settings during lint and fix without editing the repository's Biome config.
- Move legacy registry entries and reasoned Biome declarations into the config with `quality exceptions migrate [--config <file>] [--from <registry>]`. Matching root Biome overrides are removed; legacy readers remain available during upgrades.

### Changed

- Exceptable findings show the config location and declaration shape. Missing Biome exception files fail the gate, and manual Biome overrides still require repair or migration.

### Fixed

- Multiple directory exception declarations keep all exclusions and preserve the root Biome config's file selection.
- Exception migration recognizes literal computed config and legacy rule keys, and rejects dynamic keys before changing the config, Biome settings or registry.

## 0.21.1 - 2026-10-16

### Fixed

- Treat `.railway/railway.ts` and its `.py` and `.go` siblings as tool config files at any project root: `files/named-after-export` leaves them alone and the shared Biome preset permits their default export. Other files in `.railway/` and `src/railway.ts` remain checked.

## 0.21.0 - 2026-10-16

### Added

- `files/distinct-case` reports two files or folders in one folder whose names, or the files they build to, differ only by case, such as `ReadingHistory.tsx` and `readingHistory.ts`. On macOS or Windows such a pair is one path, so a checkout or a build fails. A repository that upgrades records its existing findings with `quality baseline write --rule files/distinct-case`.

## 0.20.0 - 2026-10-13

### Changed

- `imports/runtime` treats packages with a nonempty `bin` entry and no runtime folders as server code. Runtime folders take precedence in packages that also ship browser code.
- Package-root scripts, tooling folders and JavaScript or TypeScript config files are server code; client and shared code cannot import them.
- The runtime rule loads the browser-global checker only when shared source needs checking, avoiding DOM declaration parsing during Node-only CLI startup.

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/platform-node` and `@effect/platform-node-shared` 4.0.4 and Vitest 5 alongside it.
- Removes `inheritTags`. Vitest 5 gives an inline project the tags of the config file it `extends`, so a root config passes its projects to `projects` directly.
- Moves `testProjects` from `@shivaedev/quality/vitest.ts` to `@shivaedev/quality/testProjects.ts`. Change the import in each `vitest.config.ts`.

## 0.19.0 - 2026-10-12

### Added

- `imports/runtime` infers browser code in `src/client/`, server code in `src/server/` and shared code elsewhere, for packages with either runtime folder. It rejects runtime-crossing imports and shared browser globals or Node built-ins while existing explicit fences remain active.
- Shared browser-global checks include runtime destructuring defaults, reads from `globalThis` in variable bindings, parameter defaults and assignments, and class superclass expressions, while leaving locally bound names, type annotations, implements clauses and interface heritage outside the global value scan.
- `importsManifest` in `rules/imports/manifest.ts` is a `Rule<"imports/manifest", undefined>` enabled by default. It checks workspace imports against the importing package's `dependencies`, `peerDependencies` and `optionalDependencies` without configuration or a package scope convention. Tests, `test-support`, package-root `script`, `scripts` and `tooling` folders and package-root config files may also use `devDependencies`. The rule checks type imports and unresolved workspace package names as well as resolved aliases and relative paths.
- Workspace package discovery reads repository manifests independently of `sources`, so selecting only source folders preserves each member's dependency policy and checks imports of unselected workspace members. `workspacePackages` in `imports/workspace.ts` accepts an optional `root` alongside `files` and `readText` for repository discovery; readers without a root retain their supplied manifest inventory.
- Discover `quality.fences.config.ts` beside the repository root and each workspace package manifest, combining its default array of import fences with existing config-supplied fences in the shared quality report. Invalid boundary files stop the gate.
- Reject production imports of test files and anything under `test-support/` with the default `imports/no-test-code` rule, exported as `noTestCode` from `rules/imports/noTestCode.ts`. Shared code belongs in a production module that tests can import; the rule also checks type imports, re-exports and test assets and takes no registry exceptions.
- Export `trackedPaths(directory)` and `ignoredTrackedPaths(directory)` from `inventory/trackedPaths.ts`, returning promises of absolute tracked paths and tracked paths matching Git ignore rules.

### Changed

- The Biome preset reports `useConsistentArrayType` and `useConsistentCurlyBraces` at error again. Their automatic fixes stay off: array shorthand can change locally defined types, and removing JSX string braces can change rendered text.
- Run Biome 2.5.15. It reports `useArraySortCompare`, `noBaseToString` and GritQL formatting findings that 2.5.14 missed, so an upgrading repository can see new findings. It no longer flags a regular expression's `.test(value)` call under `useValidTestTitle`, so the report bridge stops correcting that case itself.
- Enable Biome's `noSelfImport`, `noReactObjectTypeAsDefaultProp`, `noMisplacedListElements` and `usePromiseRejectErrors` rules in the shared preset. A repository now fails the gate on a module that imports itself, a React component whose prop default is an array, object or function literal, an `<li>` outside `<ul>`, `<ol>` or `<menu>`, and a promise rejected with something other than an `Error`.
- The manifest dependency rule allows development dependencies in source modules explicitly blocked by package exports when runtime code cannot reach them in the scanned import graph. Public modules, transitive imports, re-exports, type references and executable entry points retain the runtime dependency boundary, including executables under tooling folders.
- Quality uses its built-in defaults when `quality.config.ts` is absent. Existing configs still load and validate; a broken config or missing explicit `--config` path fails.
- The explicitly installed pre-commit hook runs lint, then the manifest's `typecheck` and `quality:commit` scripts when present. It uses the declared npm, pnpm, yarn or bun package manager, defaulting to npm.
- Recognize regex-literal tests, generator harness parameters and native Effect failure tag handlers in the shared Biome report bridge. Keep invalid test titles, done callbacks and nested component factories reportable.
- Prefix generic binders in CLI baseline and fix helpers, CLI execution, config, decoding, engine session and violation helpers, and import project memoization with `T`, preserving their types and runtime behavior.
- Align the package's agent guidance, README, north star, roadmap and topic references around one opinionated policy with minimal repository setup. Keep the accepted warning, off and consumer Biome-override APIs visible as implementation gaps rather than recommended adoption choices.
- Explain the repository gate through a human introduction, an agent mental model and complete config, local-rule and boundary examples. Add package guidance, a north star and a roadmap, and move the detailed rule, naming, debt and shared-tooling references under `docs/`.
- Publish `docs/` alongside the README; keep agent instructions outside the package tarball.
- The Biome preset now reports a bare `process` global (`noProcessGlobal`) and a JSON import without `with { type: "json" }` (`useJsonImportAttributes`) as errors. Their automatic fixes stay disabled because Biome's own fixes hang or emit invalid syntax: `quality lint` reports them and the author repairs them by hand.
- Report misused promises, missing explicit switch cases and loose null equality as errors in the shared Biome preset. Leave their fixes disabled so authors retain promise ownership, fallback behavior and checks for both null and undefined.
- The Biome preset reports unsorted Tailwind classes at error and enables the `useSortedClasses` fix for class attributes and calls to `cn`, `clsx` and `cva`.
- `testProjects` gives each test 30 seconds instead of Vitest's 5-second default, so tests that start servers, browsers or CLIs no longer time out on a busy CI runner.

### Fixed

- Runtime code in another workspace member also removes the development-dependency exemption from export-blocked bundle inputs it reaches. Cross-member imports from test code retain the exemption.
- Reject empty import graphs even when no fences are configured, keeping source selection errors visible.
- Report unconditional skipped tests as Biome errors again, with automatic unskipping disabled. Document the PostgreSQL URL gate as the only permitted skip convention; a skipped test proves nothing.
- Keep tracked files checked even when Git ignore patterns match them, including Biome checks. A folder named `generated/` no longer exempts authored files from folder and asset naming checks; ignored, untracked output stays outside discovery.
- Name code repairs in suppression, recommended-rule, empty-import-graph and conflicting-fix guidance instead of suggesting disabled rules or new weakening declarations.

### Breaking

- Removed `QualityConfig.preCommit` and the `PreCommit` type. Put extra repository checks in `package.json` as `quality:commit`; type checking is discovered from `typecheck`. Lower staged debt explicitly with `quality baseline tighten --staged`; the hook no longer changes or stages the baseline.
- Config rejects `warn` and `off` rule levels, raised line/comment limits, `exclude`, and `structure/max-lines.testFiles`; `testProjects()` rejects suite-exclusion options. Remove these settings, keep the shared limits (or lower them), and record existing findings with `quality baseline write --rule <id>`. Keep only reasoned Biome exceptions for individual rules on explicit files or named directory exclusions; whole-check, group, file-glob and blanket declarations are rejected.

## 0.18.0 - 2026-10-06

### Added

- `quality hooks install` installs a git pre-commit hook that runs `quality hooks pre-commit`, and `quality hooks uninstall` removes it. A repository opts in by running the command; installing dependencies never installs it. The hook lives in the common git directory, so every worktree shares it, and it runs the committing worktree's own quality with that worktree's config, or blocks the commit and says to install the worktree's dependencies when that quality is missing. Install never sets `core.hooksPath`, keeps a pre-commit hook it did not write unless `--force` replaces it, and says how to call quality from that hook.
- `quality hooks pre-commit` runs `quality lint` and then each command in the config's new `preCommit.run`, from the config's folder. Every check runs even when one fails, and the output ends with the checks that failed and a `help:` line. With `preCommit.tighten`, it first lowers the baseline entries of the staged files and stages the baseline; a partly staged file keeps its entries until a later commit.

### Changed

- Build package JavaScript, declarations and source maps with TypeScript 7.

## 0.17.0 - 2026-10-06

### Added

- `inheritTags(projects, root)` in `@shivaedev/quality/vitest.ts` gives each inline Vitest project the tags declared by the config file it `extends`, which Vitest drops. A root config that gathers the projects of several packages, or whose projects extend a shared base config, passes them through it, so a tagged test runs from the root and `--tags-filter` works across the workspace. A project's own tag wins over an inherited one of the same name; projects that extend `true`, globs and file paths come back unchanged.

### Changed

- The README's story-test section shows a kit built with `@shivaedev/test-story`: a test hands its traits to the kit's `it`, acts through the kit's verbs and lets the engine run with `story.runUntil`.

## 0.16.0 - 2026-10-06

### Added

- The README states the story-test convention: a test reads as a story over a domain kit the repository keeps in `test-support/`, names its setup as traits, acts through real entry points and prints the story when it fails.
- `tests/story-setup` reports, in a test file, a top-level function named `seed…`, `make…`, `build…` or `setup…`, and each call that writes fixture files through Node's `fs` or `fs/promises`, such as `writeFileSync`, `mkdirSync` or `mkdtemp`. Its message asks for the setup as traits of the story kit and points at the convention. Files under `test-support/` are not tests, so the kit itself is not reported. The rule has no fix. A repository that upgrades records its existing findings with `quality baseline write --rule tests/story-setup`.

## 0.15.0 - 2026-10-05

### Added

- `suppressions/biome-recommended` reports each rule the installed Biome recommends that the shared preset neither sets to `error` nor declares in its `declarations.json`, so a Biome upgrade that adds or changes a recommended rule fails the gate instead of running at Biome's default level. It asks Biome itself for the recommended set, through `biome rage --linter` under the `recommended` preset, and each finding names the rule and says to set it to `error` or declare why not. It takes no registry exceptions. The shipped preset passes it, so a repository that upgrades has nothing to record.

## 0.14.0 - 2026-10-05

### Added

- The `effect-fn-functions` plugin reports a top-level function whose whole body is `Effect.gen(…)`, written as an arrow or as a function that only returns it. Write it as `const loadItem = Effect.fn("ItemStore.loadItem")(function* (id: string) { … })`, which names its span after the function, or as `Effect.fnUntraced(…)` when it needs no span. A function nested in another, an object member, a `.pipe(…)` on the `Effect.gen` and a function that runs other statements before it are not reported. The rule has no fix.
- The `effect-test-bodies` plugin reports, in test code, a callback whose whole body is `Effect.gen(function* () { … })` passed to `it`, `test` or one of their members, such as `it.effect` or `it.effect.skipIf(…)`. Pass the generator to the test instead, `it.effect("loads the item", function* () { … })`, and let the test helper run it with `Effect.gen`; `@shivaedev/effect-test/it.ts` provides such an `it`. Test code is a test file or a file under `test-support/`, as for every other rule. The rule has no fix.
- A repository that upgrades records the existing findings of the two plugins with `quality baseline write --rule biome/plugin`.

## 0.13.0 - 2026-10-05

### Changed

- Test code has one definition: a test file, as the `tests/*` rules read the name, or any file under a `test-support/` folder. `test-support/` is the one folder name for test helpers, and every rule that checks shipped code skips it. `tests/follow` and `tests/colocated` still read only test files.
- `imports/fences` skips files under `test-support/` too, beside test and spec files, so a harness may import what the tests need.
- `structure/max-lines` gives test code the test limit without configuration. `testFiles` now adds further folders, such as a Playwright suite in `e2e/`, and is empty by default: `*.test.*` and `*.spec.*` count without it, and a helper in a `test/`, `tests/` or `__tests__/` folder is source until it moves to `test-support/` or the option names its folder. A config that listed the old defaults keeps working.

## 0.12.0 - 2026-10-05

### Changed

- `imports/fences` skips test files: a file the `tests/*` rules read as a test, `*.test.ts` or `*.spec.ts` with any environment, is never a module a fence holds, so a test beside shipped code may import what it needs. Fences guard shipped code, and a test ships nowhere. Nothing turns this off.
- `suppressions/no-inline` allows `@ts-expect-error` in `*.typecheck.spec.ts` files too, the type test of a behaviour, exactly as in `*.typecheck.test.ts`.

## 0.11.1 - 2026-10-05

### Changed

- The optional `vitest` peer dependency requires Vitest 4.1.11, the latest 4.x patch.

## 0.11.0 - 2026-10-05

### Added

- The preset turns on `noNonScalableViewport` at `error`: a `<meta name="viewport">` with `user-scalable=no` stops people from zooming. The rule has no fix. A repository that upgrades records its existing findings with `quality baseline write --rule biome`.

### Changed

- The preset sets `noUndeclaredClasses` and `noInlineStyles` off and declares why: the first cannot resolve a stylesheet imported through an alias and does not know Tailwind utilities, and an inline style is the right tool for a value computed at run time.

## 0.10.0 - 2026-10-05

### Added

- `suppressions/no-ignore-deprecations` reports `compilerOptions.ignoreDeprecations` in every tsconfig the repository owns, whatever the file is named, outside the sources too, and names the line of the setting. The setting silences TypeScript's errors for deprecated options; replace the deprecated option and remove it. The rule takes no registry exceptions. A repository that upgrades records its existing findings with `quality baseline write --rule suppressions/no-ignore-deprecations`.

### Changed

- `useConsistentTestIt`, which asks for `it` over `test`, inside a `describe` too, only reports: `quality fix` no longer rewrites `test` to `it`, and the author decides.

## 0.9.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/quality`: `@shivaedev/quality/imports/fences/dsl.ts` (`fence`), `@shivaedev/quality/imports/fences/model.ts` (`Chain`, `ExampleStep`, `Examples`, `External`, `Fence`, `Target`), `@shivaedev/quality/imports/fences/selectors.ts` (`anyOf`, `anything`, `external`, `files`, `folders`, `modules`, `packages`, `scopes`, `workspace`), `@shivaedev/quality/config.ts` (`BuiltInRules`, `Level`, `QualityConfig`, `RuleSetting`, `RuleSettings`, `defineConfig`), `@shivaedev/quality/rule.ts` (`Configured`, `Finding`, `Findings`, `Rule`, `RuleContext`, `RuleInputs`, `SourceFile`, `defineRule`), `@shivaedev/quality/standard-schema.ts` (`StandardIssue`, `StandardResult`, `StandardSchemaV1`)
  - `@shivaedev/quality/vitest`: `@shivaedev/quality/vitest.ts`
- A consumer `quality.config.ts` imports `defineConfig` from `@shivaedev/quality/config.ts`, `defineRule` from `rule.ts`, `fence` from `imports/fences/dsl.ts` and the selectors from `imports/fences/selectors.ts`. `./biome`, `./tsconfig/base.json` and `./tsconfig/package.json` are unchanged.

## 0.8.2 - 2026-10-04

### Changed

- A quoted object key or type property is a foreign name, such as a query parameter an outside API reads or an environment variable, and the naming rules skip it: `{ "per_page": 50 }` passes, `{ per_page: 50 }` is a finding. The new `key-names` plugin checks unquoted keys in camelCase or PascalCase in place of `useNamingConvention`, which cannot tell a quoted key from an unquoted one, and the formatter keeps the quotes a key is written with. `schema-struct-keys` still reports a snake_case `Schema.Struct` field when it is quoted. A key finding now reports under `biome/plugin` instead of `biome/lint/style/useNamingConvention`, so a repository that upgrades records its key findings again with `quality baseline write --rule biome/plugin` and prunes the old entries with `quality baseline prune`.
- `handler-names` accepts a state setter passed as it is to an `onX` prop, such as `onOpenChange={setOpen}`. Only a handler function defined in the component needs the `handleX` name.

### Fixed

- `files/other-names` accepts a double underscore in a content file name, which separates the parts of an id, as in `forest_path__clearing.json`.
- `files/named-after-export` names a file after its default export: `export default ItemPanel`, `export default function ItemPanel`, `export default memo(ItemPanel)` and `export { ItemPanel as default }` all count as the export `ItemPanel`, where it used to report the file as exporting nothing. `noDefaultExport` still reports the default export itself. An overloaded function counts as one export, so a file whose only export is an overloaded function is now named after it.
- The preset turns off `useComponentExportOnlyModules` in `*.test.*` and `*.spec.*` files, which define the helper and harness components they render.
- `files/other-names` counts as an import of a stylesheet only a static `import`, relative or through a `#` alias that the `imports` of its `package.json` resolves, and a CSS `@import`. A quoted path in a test, such as one passed to `resolve()`, no longer counts, and a stylesheet that another stylesheet imports is shared and named in kebab-case.

## 0.8.1 - 2026-10-04

### Changed

- `imports/resolvable` takes a `#` package import of a missing file as resolved when its `imports` entry in `package.json` points into a folder that `generated` names, as it already did for a relative import. A test can then import a generated client through its alias before the generator runs, and fences see the import as an edge to that path.

## 0.8.0 - 2026-10-04

### Added

- The Biome preset checks identifier names, every rule an error without an autofix: nothing renames code, and the message names the valid shapes. `useNamingConvention` asks for camelCase values and PascalCase types without an `I` prefix, spells acronyms as words (`HttpClient`, `userId`) through `strictCase`, allows type parameters `T`, `T` plus a PascalCase name (`TItem`) and Effect's `A`, `E` and `R`, and allows object keys and type properties in camelCase or PascalCase only, so a snake_case or CONSTANT_CASE key is a finding everywhere, also in a `Record`. `useConsistentMemberAccessibility` bans `private`, `protected` and `public` in favor of `#field`, and the preset adds `useReactNamingConvention` and `useComponentExportOnlyModules`. The README's new Naming section lists every shape.
- New GritQL plugins in the preset: `constant-names` (a module-level string or number constant is CONSTANT_CASE), `schema-names` (a schema is PascalCase), `schema-struct-keys` (a snake_case `Schema.Struct` field points to `Schema.encodeKeys`), `service-layers` (no exported `XLive` or `XLayer` Layer constant; the Layer is the service's static `layer`), `handler-names` (an `onX` prop gets a `handleX` function or a forwarded `onX` prop) and `type-re-exports` (no `export type … from`). `effect-fn-spans` also asks that the operation of an `Effect.fn` span equals the name the function is bound to, as in `const loadItem = Effect.fn("ItemStore.loadItem")`.
- The preset turns on `noExportedImports`, so no module re-exports anything, package entry files included. A repository that upgrades records its existing naming and re-export findings with `quality baseline write --rule biome`.
- `files/named-after-export` names a code file after its main export, with its folders as the prefix: `listItems` lives in `items/list.ts`, and `items/listItems.ts` is a finding. A file of several exports is a camelCase topic file, a file with a single constant is a finding, and a file a script runs is kebab-case.
- `files/folder-names` names a package folder after its package, a module folder after its main file and every other folder in kebab-case, or snake_case for the folders the `content` option lists. A PascalCase folder without its main file is a finding.
- `files/other-names` names documents, data, assets and GritQL files in kebab-case, a stylesheet that one component imports after that component, a Prisma schema in camelCase and content in snake_case. A repository that upgrades records its existing file and folder findings with `quality baseline write --rule files/named-after-export --rule files/folder-names --rule files/other-names`.
- `tests/follow` names a test after what it covers: `<file>[.<environment>].test.ts` beside its file, or `<behaviour>[.<environment>].spec.ts` in camelCase for a test of its folder as a whole. The environment is at most one of `dom`, `slow` and `typecheck`; any other suffix, `.postgres` and `.integration` included, is a finding, and a test that uses the DOM without `.dom` is one too.
- `tests/colocated` reports a test in a `test`, `tests`, `__tests__` or `spec` folder: a test sits beside the code it covers. Both test rules skip the folders their `suites` option lists. A repository that upgrades records its existing test findings with `quality baseline write --rule tests/follow --rule tests/colocated`.

### Changed

- `testProjects()` runs `.spec` files beside `.test` files, `<behaviour>.dom.spec.tsx` in the DOM project and `<behaviour>.slow.spec.ts` in the slow project, and leaves out `.typecheck.spec` files. Its new `exclude` option keeps a folder that another runner owns, such as a Playwright suite, out of every project.

## 0.7.3 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

## 0.7.2 - 2026-10-04

### Fixed

- When `quality fix` stops after 5 rounds, it names every file a pass rewrote in the last round, also one that the fix pass changed and the format pass changed back. If none of them is a file it reads, it says so and how to list them.
- The snapshot `quality fix` takes for its last round holds text files only and leaves binary files out.
- `quality adopt` and an `adopt` key in the config say that `adopt` was removed in 0.7.0 and to run `quality baseline write --rule <id>` instead.
- Output into a pipe that closes early, as in `quality --help | head`, no longer crashes with `EPIPE`. Quality stops writing and exits with its own code.

## 0.7.1 - 2026-10-04

### Changed

- Autofixes that can change behavior or delete something written on purpose now report only, for 20 lint rules and one assist, and the author decides the fix: an autofix added the `u` flag to a regex later compiled by Go's regexp, and another dropped the sign of a computed index. The preset keeps `noAccessKey`, `noAriaHiddenOnFocusable`, `noAutofocus`, `noInteractiveElementToNoninteractiveRole`, `noNoninteractiveElementToInteractiveRole`, `noNoninteractiveTabindex`, `noRedundantRoles`, `useValidAriaProps`, `useValidAriaRole`, `noImportantStyles`, `noConstAssign`, `useExhaustiveDependencies`, `noFloatingPromises`, `useRegexpTest`, `useUnicodeRegex`, `noNonNullAssertion`, `useAtIndex` and `noParametersOnlyUsedInRecursion` at `error` with their fixes off, as `noUnusedPrivateClassMembers` already was, and `quality fix` skips `noDuplicateObjectKeys` and the `useSortedKeys` assist, whose fixes Biome's config cannot turn off. `quality lint` reports them all as before.

## 0.7.0 - 2026-10-04

### Changed

- **Breaking:** `quality baseline check` is gone, and so is the `adopt` config option. A config that sets `adopt` fails to load until the key is removed, and a script that runs `quality baseline check` must drop it. A finding the baseline does not cover still fails `quality lint`; a baseline that grows is no longer a failed check but a change a reviewer sees in the diff. When the failing findings are debt the baseline should keep, such as a renamed file's, the report ends with the `quality baseline write --rule …` command that records their rules again, and the pull request calls out the growth.
- `quality baseline prune` no longer fetches the full history of a shallow clone to find the merge base. With `--against`, a merge base out of reach exits 2 and asks for `git fetch --unshallow`; without it, `prune` drops fixed debt without following moves.
- `quality fix` applies Biome's lint fixes, unsafe ones included, together with its assist actions and formatting, then runs Biome's formatter once more, because a lint fix can leave code unformatted. An unsafe fix can change behavior, such as `==` becoming `===`, so review what it changed.
- `quality fix` repeats Biome's fixes and its format pass until a round rewrites nothing, because one fix can make room for another, such as a `u` flag and an `await` in one file. It stops after 5 rounds, names the files that still changed and exits 2.
- The Biome preset turns off `noProcessGlobal`, `useJsonImportAttributes`, `noMisusedPromises`, `useExhaustiveSwitchCases`, `useSortedClasses`, `noDelete`, `useConsistentArrayType`, `useConsistentCurlyBraces`, `noEqualsToNull` and `noSkippedTests`, because their autofixes changed behavior or did not terminate on real code. Its `declarations.json` declares them.
- The Biome preset sets `useConsistentMethodSignatures` to the property style explicitly, and `quality fix` applies its fix. A function member written as a property is checked strictly; where a member must stay bivariant, such as a list of rules with different options, wrap its type in `Bivariant` from `@shivaedev/types`. `Rule.configure` does, so a list of rules with different options still type-checks; the package now depends on `@shivaedev/types`.
- The Biome preset keeps `noUnusedPrivateClassMembers` at `error` but turns off its fix, so `quality fix` no longer deletes an unused private member. Whether the member is still needed or should be used is a decision for a person; `quality lint` still reports it.

### Removed

- `quality fix --lint`. `quality fix` applies the lint fixes itself.

## 0.6.0 - 2026-10-04

### Added

- Add `imports/aliased`. A relative import may name only a file in its own folder; one that goes up (`../format.ts`) or down into a subfolder (`./parts/deeper.ts`) is reported, in static imports, re-exports, side-effect imports, `import()`, `require()`, `import()` types, JSDoc `@import` tags and the paths of `vi.mock` and its kin. The message names the fix for where the import lands: a `#` alias from the `imports` of its own package's `package.json`, declared if none fits; the name of another workspace package, through a path its `exports` lists; or the name of an installed package. The rule only reports: the author picks the alias. Like every rule it is an error by default, so a repository that upgrades adopts it into its baseline.

### Changed

- The Biome preset organizes imports in five groups: Node and Bun builtins, packages, `@shivaedev/*` packages, aliases (`#…`, `@/…`, `~…`) and relative paths. `quality fix` regroups the imports of every file once; until then each file out of order is a `biome/assist/source/organizeImports` finding.

## 0.5.1 - 2026-10-04

### Changed

- `quality fix` applies only changes that keep behavior: it sorts every `package.json` and applies Biome's formatting and assist actions, such as organized imports and sorted keys. Biome's safe lint fixes, which can change behavior (for example, `noProcessGlobal` adds `import process from "node:process"`, which a browser bundle cannot load), are applied only with the new `quality fix --lint`.

### Fixed

- `quality fix` no longer hangs. Biome 2.5.14 never finishes applying the safe fix of `noProcessGlobal` to `globalThis.process`, so `quality fix` ran without end on any repository with that code. It no longer applies lint fixes by default; `quality fix --lint` still runs into this Biome bug.

## 0.5.0 - 2026-10-04

### Added

- Add the Biome preset `@shivaedev/quality/biome`. It sets the formatting (tabs, a line width of 150, double quotes), every rule Biome recommends at `error`, a list of stricter rules such as `noUnsafeTypeAssertion`, `useBlockStatements`, `noEqualsToNull`, `useConsistentArrayType` with `readonly T[]`, `noFloatingPromises` and `useExhaustiveSwitchCases`, sorted keys in JSON and object literals, and the GritQL plugins that ban ambient time, randomness, `console` and `process.env` and check `Effect.fn` span names. Its `declarations.json` declares the rules it turns off.
- Add the `biome` rule. It runs Biome, now a dependency pinned to 2.5.14, and reports each finding as `biome/<category>`, so Biome's findings take part in the baseline. `adopt: ["biome"]` adopts all of them. It also asks for a root Biome config that extends the preset. Like every rule it is an error by default, so a repository that upgrades extends the preset and adopts `biome` into its baseline.
- Add `quality fix`, which sorts every `package.json` and applies Biome's safe fixes, assist actions and formatting.
- Add the `manifests/sorted` rule. It reports every `package.json` in the repository whose keys are not in the order of sort-package-json, now a dependency pinned to 4.0.0, and every `package.json` that is not valid JSON.
- Add `@shivaedev/quality/vitest`. Its `testProjects()` sets up Vitest projects by file name: `unit` runs `*.test.ts` files in Node, `dom` runs `*.dom.test.ts` and `*.dom.test.tsx` files in happy-dom, and `slow` runs `*.slow.test.ts` files only when `--project slow` asks for it. Type tests (`*.typecheck.test.ts`) never run. `vitest` is an optional peer dependency.
- Add `comments/no-environment-pragma`, which reports a test environment set by a Vitest or Jest environment pragma. A DOM test is named `*.dom.test.ts` instead.
- Add `imports/cycles` and `imports/resolvable`, which read the import graph of the sources with the TypeScript compiler. `imports/cycles` reports each group of modules that import each other at run time, ignoring type-only imports, and takes no registry exceptions. `imports/resolvable` reports an import that resolves to nothing; its `generated` option names the folders where a relative import of a missing file is generated output. Like every rule they are errors by default, so a repository that upgrades baselines what they find. A run whose sources hold no module fails instead of passing on an empty graph.
- Add `imports/fences` and the `fence()` builder for declaring import fences in the config without patterns: `fence(name).because(reason).from(target)` with `mayNotImport`, `mayNotReach` or `mayImportOnly(...).of(...)`, demonstrated by an illegal and a legal example that the rule checks against the policy. Targets are `packages`, `folders`, `files`, `modules`, `scopes`, `anyOf`, `workspace` and `anything`, each with `.except`, and every name must exist.

### Changed

- `suppressions/no-inline` allows `@ts-expect-error` in type tests by their file name, `*.typecheck.test.ts` or `typecheck.test.ts`, and takes no options. The `declared` option is gone, so a config that sets it fails to load until it is removed.
- The `allow` lists of `comments/no-jsdoc` and `comments/max-per-file` are empty by default, so a tool pragma counts as a comment until the config allows its tag.

### Fixed

- Write all of a long report before exiting when the output is a pipe, instead of cutting it off.

## 0.4.0 - 2026-10-03

### Added

- `suppressions/biome-overrides` follows `extends` entries that name a package,
  such as a shared Biome preset, resolved from the root's `node_modules` through
  `exports` (the `biome` and `default` conditions and `*` patterns), `main` or a
  file inside the package, as Biome resolves them. A non-relative entry that
  names a file at the repository root is read as that file. The weakenings a
  preset makes count as declared when a `declarations.json` beside the preset
  declares them; any other preset weakening is reported at the `extends` line.
  A repository declaration that repeats one the preset ships is reported, and so
  is an `extends` entry that cannot be resolved or read.
- Add tsconfig presets for TypeScript 7. `@shivaedev/quality/tsconfig/base.json` is for type-checking with `noEmit`. `@shivaedev/quality/tsconfig/package.json` is the base plus declaration output, declaration and source maps, and relative `.ts` imports rewritten to `.js`, for building a package. The base sets `target` and `lib` to ESNext with bundler resolution; type-checks JavaScript with `allowJs` and `checkJs`; turns on `strict` (stating `noImplicitAny` and `strictBuiltinIteratorReturn` explicitly), `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `isolatedModules`, `erasableSyntaxOnly`, `noUncheckedSideEffectImports` and `forceConsistentCasingInFileNames`; and rejects unreachable code and unused labels. Dot access to index signatures stays allowed.

### Changed

- `suppressions/biome-overrides` merges a config with the configs it extends the
  way Biome does: a later setting of a rule, a group, `recommended` or `enabled`
  replaces an earlier one, so a weakening that the extending config sets back to
  `error` is no longer reported, while `overrides` and every `includes` list are
  appended. The `extends` of an extended config are no longer followed, since
  Biome does not apply them.

## 0.3.1 - 2026-10-03

### Changed

- `quality baseline check` fetches the full history with `git fetch --unshallow`
  when a shallow clone does not reach the merge base, and looks for it again
  before it exits 2. The fetch never stops to ask for a
  password.

## 0.3.0 - 2026-10-03

### Added

- Add comment rules, each an error by default: `comments/no-jsdoc` (with an
  `allow` list of tool pragmas such as `@vitest-environment`),
  `comments/no-line-reference`, `comments/no-pr-reference`, `comments/no-banner`,
  `comments/no-todo` and `comments/max-per-file` (2 comments per file by
  default; a block comment or a run of adjacent line comments counts once, and
  pragmas and directives are not counted). They find comments with the
  TypeScript parser, so strings, template literals, regular expressions and JSX
  text never count.

- Add suppression rules, each an error by default:
  `suppressions/no-inline` reports every comment directive that silences a
  linter, the compiler or a formatter (`biome-ignore…`, `@ts-ignore`,
  `@ts-expect-error`, `@ts-nocheck`, `eslint-disable…`, `prettier-ignore` and
  their equivalents for Oxlint, Stylelint, Deno, TSLint and Flow), in
  TypeScript and JavaScript modules and in CSS, SCSS and Less files, except
  `@ts-expect-error` in type-test files the config declares with a reason;
  `suppressions/no-double-cast` reports casts through `unknown`, `any` or
  `never`; `suppressions/biome-overrides` reports a Biome setting that turns a
  lint rule, group, domain, assist action, the linter, the assist or the
  formatter off or down, per language too, or keeps files out of a check
  through an `includes` list, unless the quality config declares it with its
  rule, its `includes` and a reason. Both rules report a declaration that
  matches nothing. Coverage hints stay allowed.

- Add `quality baseline check [--against <ref>]`, which compares the baseline
  with its version at the merge base of `HEAD` and the target branch
  (`origin/HEAD`, `origin/main` or `origin/master` by default) and fails when it
  gained an entry, a higher `count`, or a rule baselined for the first time. Comparing with the merge base means a branch that is behind never
  fails. An entry whose file git sees as moved is compared with its old path. It
  exits 2 without a git work tree, a target or a merge base, and says to fetch
  more history in a shallow clone.

- Add the `adopt` config key: a rule enters the baseline for the first time only
  while `adopt` names it, so the adoption shows in the config's diff. The check
  fails when `adopt` names a rule with nothing baselined.

- Add `quality baseline tighten [--staged]`, which lowers and removes the
  entries of the files changed since `HEAD`, or staged for the next commit, and
  leaves every other line as it is. Run it in a pre-commit hook and stage the
  baseline again.

- Add `quality baseline migrate [--from <file>]`, which moves a baseline from
  the earlier JSON format to the configured file. An old entry that stored a
  size becomes that size less the rule's current limit, and an entry whose file
  is now within the limit is dropped.

- `quality baseline prune` and `tighten` carry the entry of a file that git
  sees as moved to its new path, at the lower of its old count and what the
  file has now.

- Add `registrable: false` to `defineRule`, for a rule the registry must never
  excuse. The suppression rules set it, so a registry entry that names one fails
  the gate as stale; existing suppressions are adopted through the baseline.

### Changed

- **Breaking:** The baseline is a JSON Lines file, `quality/baseline.jsonl` by
  default, with one entry per line (`{"path":…,"rule":…,"count":…}`) sorted by
  path and then rule. `count` is the number of violations; for a rule with a
  limit, such as `structure/max-lines` or `comments/max-per-file`, it is the
  amount over the limit, so changing a limit shifts every count of the rule. A
  repository with a `quality/baseline.json` fails to run until it runs
  `quality baseline migrate`.

- **Breaking:** A finding reports `count` (the violations it stands for, 1 by
  default) and `threshold` (the limit it applied) instead of `measure`. A local
  rule that set `measure` reports the amount over its limit as `count`.

- `quality baseline write --rule <id>` records a rule that the baseline already
  covers again, replacing its entries, for example after a limit change.
  `quality baseline check` fails on any entry this raises.

- `quality lint` passes a baseline entry that allows more than is left,
  including a file with no violations left, and lists it as a note. An entry for
  a rule that is off or unknown still fails.

- `quality baseline write --rule` and `prune` rewrite only the lines they add,
  lower or remove, and never re-sort or reformat the rest.

- **Breaking:** The comment rules are on by default, so upgrading fails a
  repository with existing comment violations until it fixes them or adopts the
  rules with `quality baseline write --rule <id>`.

- **Breaking:** The suppression rules are on by default, so upgrading fails a
  repository with inline suppressions, double casts or undeclared Biome
  overrides until it fixes them, declares its Biome overrides, or adopts the
  rules with `quality baseline write --rule <id>`.

- Comment rules also skip the Oxlint, Stylelint, Deno, TSLint and Flow
  directives, like the other compiler and linter directives.

- Depend on `typescript`, resolved to the TypeScript 6 compiler API, to find
  comments.

- Remove the JSDoc from the package's own source; the README documents the
  config, rule and finding fields.

- Consolidate duplicate test cases around observable package behavior.

- Validate packed consumers and executable bins through the shared workspace gate.

## 0.2.0 - 2026-09-28

### Changed

- **Breaking:** Take `effect`, `@effect/platform-node` and
  `@effect/platform-node-shared` as peer dependencies pinned to exact versions
  instead of dependencies, so an install holds one copy of Effect. pnpm, npm
  and Bun install them with the package. Migrate a repository that depends on
  Effect to the pinned versions, 4.0.0-rc.112, before upgrading.

### Fixed

- Pin `@effect/platform-node-shared` to the `effect` version, so the `quality`
  command starts after a fresh install. Before, `@effect/platform-node` resolved
  a newer `@effect/platform-node-shared` prerelease than its `effect`, and the
  command crashed on start importing modules that `effect` lacks.

## 0.1.1 - 2026-09-26

### Changed

- Load only the Node modules the `quality` command uses, so it starts in about
  half the time.

## 0.1.0 - 2026-09-26

### Added

- Add the `quality` command line: `lint` runs every rule and prints one report
  grouped by rule, `baseline write` records existing violations and
  `baseline prune` drops fixed debt. It exits 0 when the gate passes, 1 when it
  fails and 2 when it cannot run.
- Add `defineConfig` for a typed `quality.config.ts`: sources, exclusions in
  `.gitignore` syntax, a level and typed options per rule, and repository rules.
  The config is validated when loaded, and every rule defaults to `error`.
- Add `defineRule` for repository rules, with options declared by any Standard
  Schema.
- Add the shrink-only baseline: a baselined file may not gain violations or grow
  past its measure, and an entry that allows more than is left fails until it is
  pruned. Existing baselines adopt a new rule only by name.
- Add the registry of permanent exceptions: each entry names a rule, a file,
  optionally a subject, and a reason, and an entry that covers nothing fails.
- Add `structure/max-lines`: 150 lines per source file and 300 per test file by
  default, with configurable limits and test patterns.
