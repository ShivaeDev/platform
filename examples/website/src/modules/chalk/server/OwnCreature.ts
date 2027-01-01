import { query } from "@shivaedev/contract/operation.ts";
import { findOwnCreature } from "#modules/chalk/server/findOwnCreature.ts";

// The creature of the visitor who asks: the little avatar that flies over the page for them. The id of their account stays on the server.
export const OwnCreature = query("ownCreature", {
	*run() {
		const { userId: _userId, ...publicCreature } = yield* findOwnCreature;
		return publicCreature;
	},
});
