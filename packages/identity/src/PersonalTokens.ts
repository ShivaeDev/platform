import { Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { identityPersonalTokensWire } from "#generated/PersonalTokens.ts";
import { SessionUser } from "#identity.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { PersonalTokenFields } from "#PersonalTokenFields.ts";
import { ownProfile } from "#server/better-auth/ownProfile.ts";
import { PersonalTokenRows } from "#server/personal-tokens/Rows.ts";

const ListTokens = query("list", {
	*run() {
		const { id } = yield* SessionUser;
		return yield* (yield* PersonalTokenRows).ofOwner(id);
	},
});

const CreateToken = command("create", {
	payload: PersonalTokenFields,
	*run({ name }) {
		// A guest is gone after a day, and a program would then act for nobody.
		if ((yield* ownProfile()).isGuest) {
			return yield* new Forbidden({ message: "A token needs an account of your own." });
		}
		const { id } = yield* SessionUser;
		return { name, value: yield* (yield* PersonalTokenRows).create(id, name) };
	},
});

const RevokeToken = command("revoke", {
	payload: { id: Schema.String },
	*run({ id }) {
		const { id: owner } = yield* SessionUser;
		yield* (yield* PersonalTokenRows).revoke(owner, id);
	},
});

export const PersonalTokens = defineModule({
	middleware: AuthenticatedUser,
	name: "identity.personalTokens",
	operations: [ListTokens, CreateToken, RevokeToken],
	wire: identityPersonalTokensWire,
});
