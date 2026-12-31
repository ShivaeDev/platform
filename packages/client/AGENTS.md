# @shivaedev/client

You are changing what an app's browser side does before anything is drawn: who is signed in, which host it talks to, whether the page is still current, and what a failed call means to a person. It also opens an app on Effect UI. An app on React and an app on Effect UI both stand on this package, so a session ends, retries and is remembered the same way in both.

The ideal is a set of native atoms, Effects and plain functions that a view reads. State belongs to an atom in the caller's registry, and nothing here holds a session of its own. Pages and addresses are proved by the stories here, on a small app of books. What both view libraries share is proved in `packages/react`: its notes app is drawn a second time with Effect UI there, and both run the same stories until React goes.

When goals conflict, they win in this order:

1. **The session tells the truth.** Another person's data never outlives a change of identity, a failed check keeps trying instead of signing anybody out, and only the server's answer ends a session.
2. **Only `src/ui` draws.** The rest imports neither React nor `effect/ui`, and this is what lets both share it. `src/ui` opens an app on Effect UI: `sessionApp` decides who sees which page, `personLayer` gives each person a registry that ends with their session, and `page` and `part` read a contract's queries, remember, draw and send.
3. **Native Effect stays visible.** Return the atom or the Effect, not a wrapper around it.
4. **It loads anywhere.** A build renders pages without a window, so a module reads the browser when it is called and not when it is imported. Better Auth is an optional peer, and only `adapters/makeAuth.ts` reaches it.
