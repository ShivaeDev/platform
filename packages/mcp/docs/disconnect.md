# Let people see and disconnect their clients

Identity has a ready module for this. Make a registration for it and put it in the list of your app's modules:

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

Then add `grants`, which you got [with the endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), to the `services` of your host.

The page is yours. The browser takes the contract from `@shivaedev/identity/generated/ConnectedClients.ts`:

| What the person does | The call                                |
| -------------------- | --------------------------------------- |
| sees their clients   | `useQuery(client.list.query())`         |
| disconnects one      | `client.disconnect` with its `clientId` |

`list` gives the newest connection first, each with its `clientId`, `name`, `connectedAt` and `scopes`. The client chose its name itself, and it is `null` when the client gave none. A client whose `scopes` include `offline_access` stays connected until the person disconnects it. Nobody sees or ends the clients of somebody else.

After `disconnect` the client's next call is refused, and it cannot renew its token. The list is current as soon as the command is done.

Changing a password, setting a new one through the reset link, banning a person or deleting them ends all their clients without any code of yours. To do the same from your own server code, call `revokeAllClients(userId)` of `OauthGrants`.
