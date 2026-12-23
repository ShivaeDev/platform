import { Option, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import type { Viewer } from "@shivaedev/contract/readPolicy.ts";
import { identityConnectedClientsWire } from "#generated/ConnectedClients.ts";
import { SessionUser } from "#identity.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { OauthGrants } from "#server/oauthGrants.ts";

const connectedClients = collection("identity.connectedClients", Schema.String, { userId: Schema.String });

function ownClients(viewer: Option.Option<Viewer> = Option.none()) {
	return Option.toArray(viewer).map(({ id }) => connectedClients.bucket.userId(id));
}

const ListConnectedClients = query("list", {
	reads: (_payload, viewer) => ownClients(viewer),
	*run() {
		const { id } = yield* SessionUser;
		return yield* (yield* OauthGrants).list(id);
	},
});

const DisconnectClient = command("disconnect", {
	invalidates: (_payload, viewer) => ownClients(viewer),
	payload: { clientId: Schema.String },
	*run({ clientId }) {
		const { id } = yield* SessionUser;
		yield* (yield* OauthGrants).revokeClient(id, clientId);
	},
});

export const ConnectedClients = defineModule({
	middleware: AuthenticatedUser,
	name: "identity.connectedClients",
	operations: [ListConnectedClients, DisconnectClient],
	wire: identityConnectedClientsWire,
});
