import { query } from "@shivaedev/contract/operation.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";

export const Mine = query("mine", {
	*run() {
		const { colour, hat, id, name } = yield* ownCreature;
		return { colour, hat, id, name };
	},
});
