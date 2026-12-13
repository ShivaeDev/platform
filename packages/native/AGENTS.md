# @shivaedev/native

This package makes an application's phone app one more client of the same host instead of a second project with its own facts. The app that people install shows the web application's own page from its bundle, so the stores, the phone's system, the auth declaration and the host must all agree on who it is. Written down in each of those places, the facts drift, and the failure is silent: a wrong certificate or origin only shows as a login that is never offered or a session that is refused.

The ideal is one plain declaration that everything else is derived from. It holds only facts nobody can derive, it is data that a browser, a server and a build script can all import, and a mistake in it stops the program that reads it with a message naming the field. A key exists only when something in this package reads it, so a declaration never promises a part that does not exist.

When goals conflict, one declaration comes first, then refusing a wrong value early over accepting it and failing on a phone, then deriving a value over asking for it, then a short declaration. Some values cannot change after the first store release, such as the app id and the page's origin, because stored logins and data belong to them; treat a change to how they are derived as breaking for every installed app.

Sessions, origin checks and CORS for the phone's page belong to [identity](../identity/README.md#bundled-native-clients) and [server](../server/README.md); this package only hands them the origins.

Read the [README](README.md) for usage and the repository [AGENTS.md](../../AGENTS.md) for how the packages fit together.
