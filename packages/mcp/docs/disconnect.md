# Let people disconnect a client

Add `grants`, which you made [with the endpoint](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app), to the `services` of your host. A command can then end a connection:

```ts
import { Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";

export const Disconnect = command("disconnect", {
	payload: { clientId: Schema.String },
	*run({ clientId }) {
		const { id } = yield* SessionUser;
		yield* (yield* OauthGrants).revokeClient(id, clientId);
	},
});
```

The client's next call is refused, and it cannot renew its token. `list` gives the ids of a person's clients, and `revokeAllClients` ends them all. Banning or deleting a person ends theirs too.

**A new password does not disconnect anybody.** After a break-in, the person also has to disconnect every client. Say so on the page where they reset it.
