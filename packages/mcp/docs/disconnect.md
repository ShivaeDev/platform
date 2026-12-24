# Let people see and disconnect their clients

The page is ready. It shows the address that people add to their assistant, one line on how to use it, and the programs they have connected, each with a button to disconnect it. Its data comes from a module of Identity.

1. Make a registration for the module and put it in the list of your app's modules:

   ```ts
   import { ConnectedClients } from "@shivaedev/identity/ConnectedClients.ts";
   import type { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";
   import { applicationServices } from "@shivaedev/server/applicationServices.ts";

   export const connectedClientsRegistration = {
   	applicationServices: applicationServices<OauthGrants>(),
   	module: ConnectedClients,
   } satisfies AppModule;
   ```

2. Add `grants`, which you got [with the endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), to the `services` of your host.

3. Add the page beside the consent page, with the name of your app:

   ```ts
   import { connectedAppsPage } from "@shivaedev/mcp/client/connectedAppsPage.ts";
   import { consentPage } from "@shivaedev/mcp/client/consentPage.ts";

   export const appModules = [...modules, consentPage({ app: "Notes" }), connectedAppsPage({ app: "Notes" })] as const;
   ```

It is at `/connected-apps`, for everybody who is signed in, so link to it from your menu or your account page: `<Link to="/connected-apps">Connected apps</Link>`. It names the address `/mcp` of your app, so keep your endpoint there.

The newest connection comes first. Each program chose its name itself. One that may stay connected does so until the person disconnects it. Nobody sees or ends the clients of somebody else.

After **Disconnect** the client's next call is refused, and it cannot renew its token.

Changing a password, setting a new one through the reset link, banning a person or deleting them ends all their clients without any code of yours. To do the same from your own server code, call `revokeAllClients(userId)` of `OauthGrants`.
