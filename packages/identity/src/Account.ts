import { Option, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { identityAccountWire } from "#generated/Account.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import { createCopyLink } from "#server/better-auth/copyLinks.ts";
import { ownProfile } from "#server/better-auth/ownProfile.ts";
import { removeSignIn } from "#server/better-auth/removeSignIn.ts";
import { userKeys } from "#users.ts";

const Profile = query("profile", {
	guests: true,
	reads: (_payload, viewer) => Option.toArray(viewer).map(({ id }) => userKeys.item(id)),
	*run() {
		return yield* ownProfile();
	},
});

const CopyLink = command("copyLink", {
	*run() {
		return yield* createCopyLink();
	},
});

const DeleteAccount = command("delete", {
	payload: { email: Schema.optionalKey(Schema.String), password: Schema.optionalKey(Schema.Redacted(Schema.String)) },
	*run(proof) {
		yield* (yield* AccountDeletion).delete(proof);
	},
});

const RemoveSignIn = command("removeSignIn", {
	payload: { id: Schema.String },
	*run({ id }) {
		yield* removeSignIn(id);
	},
});

export const Account = defineModule({
	middleware: AuthenticatedUser,
	name: "identity.account",
	operations: [Profile, CopyLink, RemoveSignIn, DeleteAccount],
	wire: identityAccountWire,
});
