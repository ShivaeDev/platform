# @shivaedev/client

You are changing what an app's browser side does around its pages: who is signed in, which host it talks to, whether the page is still current, and what a failed call means to a person. `src/ui` also opens an app on Effect UI. An app on React stands on the rest of it, so a session ends, retries and is remembered the same way in both.

The ideal is a set of native atoms, Effects and plain functions that a view reads. State belongs to an atom in the caller's registry, and nothing here holds a session of its own.

When goals conflict, they win in this order:

1. **The session tells the truth.** Another person's data never outlives a change of identity, a failed check keeps trying instead of signing anybody out, and only the server's answer ends a session.
2. **Only `src/ui` draws.** The rest imports neither React nor `effect/ui`, which is what lets both share it. What `src/ui` draws itself, such as a notice, is made of `kit`'s controls and looks.
3. **Native Effect stays visible.** Return the atom or the Effect, not a wrapper around it.
4. **It loads anywhere.** A build renders pages without a window, so a module reads the browser when it is called and not when it is imported. Better Auth is an optional peer, and only `adapters/makeAuth.ts` reaches it.

Only agents write pages, so a mistake should fail to compile with a sentence that names the fix. Those sentences stand in the types, such as `pageChecks.ts`, `partChecks.ts` and `needs.ts`. TypeScript reads the fields of a page in their order, which decides some of their names.

A package that brings a ready part, as `account` does, names the contract that it needs in `contract` of its `part` and gets the app's own client as `api`. What belongs to the whole app, such as something that ends before a sign-out, joins `sessionApp` as an `AppPart`.

What both view libraries share is proved in `packages/react`, where the notes app is drawn a second time with Effect UI and both run the same stories. The pages under `test-support/uses` are screens of our apps: change those first when you try another way to write a page, because they show what it costs an app.
