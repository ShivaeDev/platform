# Let people see and disconnect their clients

Add `grants`, which you got [with the endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), to the `services` of your host. A query can then list the clients of a person, and a command can end a connection:

```ts
import { Schema } from "effect";
import { command, query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";

export const Connected = query("connected", {
	*run() {
		const { id } = yield* SessionUser;
		return yield* (yield* OauthGrants).list(id);
	},
});

export const Disconnect = command("disconnect", {
	payload: { clientId: Schema.String },
	*run({ clientId }) {
		const { id } = yield* SessionUser;
		yield* (yield* OauthGrants).revokeClient(id, clientId);
	},
});
```

`list` gives the newest connection first, each with its `clientId`, `name`, `connectedAt` and `scopes`. The client chose its name itself, and it is `null` when the client gave none. A client whose `scopes` include `offline_access` stays connected until the person disconnects it.

After `revokeClient` the client's next call is refused, and it cannot renew its token. `revokeAllClients` ends all clients of a person. Setting a new password through the reset link, banning a person or deleting them ends theirs without any code of yours.

An open page does not notice by itself that a client is gone. Name the same [key](https://github.com/ShivaeDev/platform/tree/main/packages/contract#what-makes-a-list-update) in the query's `reads` and the command's `invalidates`, and the list is current as soon as the command is done.
