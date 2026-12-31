import { query } from "@shivaedev/contract/operation.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";

export const Mine = query("mine", {
	*run() {
		const { userId: _userId, ...face } = yield* ownCreature;
		return face;
	},
});
