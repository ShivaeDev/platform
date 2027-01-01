# The pages for programs in a React app

The [tools, the sign-in and the endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app) are the same as for Effect UI. The page that asks the person and the one with their programs go to your client modules, with the name of your app and [what a program can do](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app):

```ts
import { connectedAppsPage } from "@shivaedev/mcp/client/connectedAppsPage.ts";
import { consentPage } from "@shivaedev/mcp/client/consentPage.ts";

export const appModules = [
	...modules,
	consentPage({ app: "Notes", can: ["read your notes", "add and remove notes"] }),
	connectedAppsPage({ app: "Notes" }),
] as const;
```

The second one is at `/connected-apps` and needs [its module on the server](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app). Link to it from your menu or your account page: `<Link to="/connected-apps">Connected programs</Link>`.

For [personal tokens](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/personal-tokens.md), name the module and put `PersonalTokensPanel` on a page of yours:

```tsx
import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";
import { PersonalTokensPanel } from "@shivaedev/mcp/client/PersonalTokensPanel.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";

export const tokensModule = clientModule({ PersonalTokens }, () => ({}));
```
