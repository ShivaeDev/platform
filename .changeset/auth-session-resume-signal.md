---
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/contract`: `makeClient` no longer takes `resume` or `resumeWindow`. The client reads its resume source from `ResumeSource` in `resume.ts`, an Effect reference in its atom runtime whose default watches the current window's visible `online`, `visibilitychange` and `pageshow` events. A native shell provides its source once, before it creates its clients and session check: `Atom.runtime.addGlobalLayer(Layer.succeed(ResumeSource, appResume({ native, window })))`, where `native` is the source it passed as `resume`.
- `@shivaedev/contract`: `resumeSignal` takes an atom runtime and reads that runtime's `ResumeSource`: replace `resumeSignal({ window, native })` with `resumeSignal(runtime)`, and provide a native source as above.
- `@shivaedev/contract`: the `resumeSources.ts` module and its `resumeSources({ window, native })` are removed; use `appResume({ window, native })` from `resume.ts`, which returns one combined source.
- `@shivaedev/react`: `SessionRuntime`, the `runtime` option of `authSession` and `rememberedAuthSession`, is now a full `Atom.AtomRuntime<never, unknown>` instead of an object with only `atom`, because the session check reads the runtime's `ResumeSource`; pass an `Atom.runtime(...)` result.

### Added

- `@shivaedev/react`: `authSession` reads `ResumeSource` from its runtime, so a native shell's provided source makes the session check ask again when the app comes back, together with its live queries, including a check still on the wire. The default source now includes `pageshow`, such as a back-forward cache restore.
