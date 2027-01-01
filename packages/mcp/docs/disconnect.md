# Let people see and disconnect their clients

The page is ready. It shows the address that people add to their assistant, one line on how to use it, and the programs they have connected, each with a button to disconnect it. Its data comes from a module of Identity.

1. Make a registration for the module and put it in the list of your app's modules:

   ```ts
   import { ConnectedClients } from "@shivaedev/identity/ConnectedClients.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";

   export const connectedClientsRegistration = { module: ConnectedClients } satisfies AppModule;
   ```

2. In `src/server/web.ts`, return `services: mcp.grants` beside the `routes`. `mcp` is what `betterAuthMcp` gave you [for the endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app).

3. Show it. It came with [the page that asks the person](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app) and is at `/connected-apps`, for everybody who is signed in, so link to it from your menu. It is also a part for a page of your own, such as the account page:

   ```ts
   import { ConnectedPrograms } from "@shivaedev/mcp/client/ui/ConnectedPrograms.ts";

   h.section(h.h2("Connected apps"), ConnectedPrograms(h));
   ```

   It names the address `/mcp` of your app, so keep your endpoint there.

The newest connection comes first. Each program chose its name itself. One that may stay connected does so until the person disconnects it. Nobody sees or ends the clients of somebody else.

After **Disconnect** the client's next call is refused, and it cannot renew its token.

Changing a password, setting a new one through the reset link, banning a person or deleting them ends all their clients without any code of yours.
