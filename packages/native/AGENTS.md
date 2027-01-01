# @shivaedev/native

This package makes an application's phone app one more client of the same host instead of a second project with its own facts. The stores, the phone's system, the auth declaration and the host must all agree on who the app is. Written down in each of those places, the facts drift, and the failure is silent: a wrong certificate or origin only shows as a file the phone ignores or a session that is refused.

When goals conflict, one declaration comes first, then refusing a wrong value early over failing on a phone, then deriving a value over asking for it, then a short declaration.

## The declaration

It holds only facts nobody can derive, and it is data that a browser, a server and a build script can all import. A key exists only when something in this package reads it.

Some values cannot change after the first store release, such as the app id and the page's origin, because stored logins and data belong to them. Treat a change to how they are derived as breaking for every installed app.

## The generated projects

The Android and iOS projects are output. An application never edits or commits them, so a key that leaves the declaration takes all its traces with it, and a Capacitor upgrade is one change here.

- **One part for each key.** Everything a key adds to the projects stands in one part in `src/projects/partsOf.ts`, or in `src/projects/optionalParts.ts` when it brings a plugin, and no condition anywhere else.
- **Packages an application has to list** stand once, in `companions` of `package.json`, under the module whose import makes them necessary. `sync` asks for them and Quality accepts them from there.
- **Never guess at a template.** The projects start from the installed Capacitor's own, and a changed one stops the command by name. A digest goes into `src/projects/templateDigests.ts` only after you compared the new file with what the projects get instead.
- **Only touch what is ours.** The command never writes into or deletes from what somebody else made, and never through a link. The two exceptions are the application's `.gitignore`, to which it appends, and a plugin's `Package.swift`, of which the application gets its own copy, because pnpm shares that file with its store. It reads and checks everything before its first write, so a refusal changes nothing.

For a new major version of a plugin, read its migration page to the end and say for each line whether it touches us. The test phone in `packages/test-kits/src/native` takes its rules from the installed plugin's source, not from memory, or its stories stay green while every phone fails. Generated text proves nothing about Gradle or Xcode, so a workflow compiles the projects for real.

## Parts in several folders

Read [the contract of `updates`](src/feed/AGENTS.md) before you change `src/server/feed` or the part in `src/client/parts`, and [the contract of `push`](src/projects/push/AGENTS.md) before you change its part there.

Sessions, origin checks and CORS for the phone's page belong to `identity` and `server`; this package only hands them the origins.
