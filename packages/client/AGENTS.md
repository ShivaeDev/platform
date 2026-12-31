# @shivaedev/client

You are changing what an app's browser side does before anything is drawn: who is signed in, which host it talks to, whether the page is still current, and what a failed call means to a person. An app on React and an app on Effect UI both stand on this package, so a session ends, retries and is remembered the same way in both.

The ideal is a set of native atoms, Effects and plain functions that a view reads. State belongs to an atom in the caller's registry, and nothing here holds a session of its own.

When goals conflict, they win in this order:

1. **The session tells the truth.** Another person's data never outlives a change of identity, a failed check keeps trying instead of signing anybody out, and only the server's answer ends a session.
2. **No view library.** Nothing here imports React or `effect/ui`, and a file that needs one belongs to the package that draws. This is what lets both share it.
3. **Native Effect stays visible.** Return the atom or the Effect, not a wrapper around it.
4. **It loads anywhere.** A build renders pages without a window, so a module reads the browser when it is called and not when it is imported. Better Auth is an optional peer, and only `adapters/makeAuth.ts` reaches it.
