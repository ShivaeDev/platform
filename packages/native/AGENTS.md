# @shivaedev/native

This package makes an application's phone app one more client of the same host instead of a second project with its own facts. The app that people install shows the web application's own page from its bundle, so the stores, the phone's system, the auth declaration and the host must all agree on who it is. Written down in each of those places, the facts drift, and the failure is silent: a wrong certificate or origin only shows as a file the phone ignores or a session that is refused.

When goals conflict, one declaration comes first, then refusing a wrong value early over failing on a phone, then deriving a value over asking for it, then a short declaration.

## The declaration

Everything else is derived from it. It holds only facts nobody can derive, it is data that a browser, a server and a build script can all import, and a mistake in it stops the program that reads it with a message naming the field. A key exists only when something in this package reads it.

Some values cannot change after the first store release, such as the app id and the page's origin, because stored logins and data belong to them. Treat a change to how they are derived as breaking for every installed app.

## The generated projects

The Android and iOS projects are output. An application never edits or commits them, so a key that leaves the declaration takes all its traces with it, and a Capacitor upgrade is one change here.

- **One part for each key.** Everything a key adds to the projects stands in one part in `src/projects/partsOf.ts`, or in `src/projects/optionalParts.ts` when it brings a plugin, and no condition anywhere else. A development build is a part too, and refuses a release.
- **Packages an application has to list** stand once, in `companions` of `package.json`, under the module whose import makes them necessary. `sync` asks for them and Quality accepts them from there.
- **Never guess at a template.** The projects start from the installed Capacitor's own, and one that changed in a file they do not take as it is stops the command by name. A digest goes into `src/projects/templateDigests.ts` only after you compared the new file with what the projects get instead.
- **Only touch what is ours.** The command never writes into or deletes from what somebody else made, and never through a link. There are two exceptions: it appends to the application's `.gitignore`, also when that is a link, and it gives the application its own copy of a plugin's `Package.swift` before Capacitor edits it, because pnpm shares that file with its store. It reads and checks everything before its first write, so a refusal changes nothing.

For a new major version of a plugin, read its migration page to the end and say for each line whether it touches us. The test phone in `packages/test-kits/src/native` takes its rules from the installed plugin's source, not from memory, or its stories stay green while every phone fails. Generated text proves nothing about Gradle or Xcode, so a workflow compiles the projects for real.

## Parts in several folders

Read [the contract of `updates`](src/feed/AGENTS.md) before you change `src/server/feed`, `src/server/nativeUpdates.ts` or the part in `src/client/parts`, and [the contract of `push`](src/projects/push/AGENTS.md) before you change its part there.

Sessions, origin checks and CORS for the phone's page belong to [identity](../identity/docs/other-origins.md#a-phone-shell-that-you-built-yourself) and [server](../server/README.md); this package only hands them the origins.
