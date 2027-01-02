# @shivaedev/client

You are changing what an app's browser side does around its pages: who is signed in, which host it talks to, whether the page is still current, and what a failed call means to a person. `src/ui` opens the app and draws its pages.

The ideal is a set of native atoms, Effects and plain functions that a view reads. State belongs to an atom in the caller's registry, and nothing here holds a session of its own.

When goals conflict, they win in this order:

1. **The session tells the truth.** Another person's data never outlives a change of identity, a failed check keeps trying instead of signing anybody out, and only the server's answer ends a session.
2. **Only `src/ui` draws.** The rest does not import `effect/ui`, so each rule about the session can be read and tested without a page. What `src/ui` draws itself, such as a notice, is made of `kit`'s controls and looks.
3. **Native Effect stays visible.** Return the atom or the Effect, not a wrapper around it.
4. **It loads anywhere.** A build renders pages without a window, so a module reads the browser when it is called and not when it is imported. Better Auth is an optional peer, and only `adapters/makeAuth.ts` reaches it.

Only agents write pages, so a mistake should fail to compile with a sentence that names the fix. Those sentences stand in the types, such as `pageChecks.ts`, `partChecks.ts` and `needs.ts`. TypeScript reads the fields of a page in their order, which decides some of their names.

A package that brings a ready part, as `account` does, names the contract that it needs in `contract` of its `part` and gets the app's own client as `api`. What belongs to the whole app, such as something that ends before a sign-out, joins `sessionApp` as an `AppPart`.

The notes app under `test-support/notes` is a whole app with a server, a browser and a phone, and proves what happens to a session. The pages under `test-support/uses` are screens of our apps: change those first when you try another way to write a page, because they show what it costs an app.

## How a session lives and ends

When Ada signs out and Ben signs in on the same laptop, nothing of hers may show, not even for one frame. So each person has an `AtomRegistry` of their own, with its own connection, and a page that needs somebody signed in belongs to it. When the person changes, all of it goes: query values, what was typed and the connection. Only the answer to who is signed in lives in the registry of the page, `sessionHome`.

- **The person's id decides, not the session's.** A new password gives Ada a new session with the same id, so her screen and her half-written note stay. The server knows an open connection by the session it began with, so the client opens a new one.
- **A refusal ends nothing by itself.** `Unauthorized` from a query or a command has the session asked for again, once for however many were refused together. If the same person is still there, the refused queries are read once more. Only a query that is refused again after that leads to the sign-in page.
- **The last value stays** while the session is being asked for, since the cause may be a server that was away for a moment.
- **To close a registry undoes nothing on the server.** A write that has arrived there goes on.
- **What is on the device belongs to the person too:** the stored answers, the remembered session and the drafts. A sign-out removes all three, and so does somebody else who signs in. While nobody knows yet who is signed in, nothing is removed.
