# The pages for programs on Effect UI

An app on [Effect UI](https://github.com/ShivaeDev/platform/tree/main/packages/client#open-an-app-on-effect-ui) spreads two pages into its own. One asks a person whether a program may use the app as them, the other shows the programs they connected.

```ts
// src/client/AppRoute.ts
import { Route } from "effect/ui";
import { programRoutes } from "@shivaedev/mcp/client/ui/programRoutes.ts";

export const AppRoute = Route.union({ ...programRoutes, Home: Route.make("/"), Missing: Route.make("/*"), SignIn: Route.make("/sign-in") });
```

```ts
// among the `pages` of sessionApp
import { programPages } from "@shivaedev/mcp/client/ui/programPages.ts";

...programPages({ can: ["read your lists", "add to them and tick things off"] }),
```

The pages need one contract, and the app does not compile without it:

```ts
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";

export const { api, client } = connect({ connectedClients: ConnectedClients, lists: Lists });
```

The lines of `can` stand under "It can", and the person reads them just before they allow it. Write one short line for each kind of thing your tools read or change, in the person's words. The pages call the app by the `<title>` of your `index.html`.

The server's side is the same as for React, so [set up the tools and the sign-in](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app) first.

## Put them into your settings

The list of programs is also a part for a page of your own. It shows the address that people give to their program, with a button that copies it, and what is connected:

```ts
import { ConnectedPrograms } from "@shivaedev/mcp/client/ui/ConnectedPrograms.ts";

h.section(h.h2("Connected apps"), ConnectedPrograms(h));
```

`PersonalTokensPanel(h)` from `@shivaedev/mcp/client/ui/PersonalTokensPanel.ts` makes and removes [personal tokens](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/personal-tokens.md). It needs `personalTokens: PersonalTokens` in `connect`, from `@shivaedev/identity/generated/PersonalTokens.ts`. A new token is on the page once, and it is gone when the person leaves the page.
