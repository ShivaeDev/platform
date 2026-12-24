import { Option, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { identityAccountWire } from "#generated/Account.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import { createCopyLink } from "#server/better-auth/copyLinks.ts";
import { ownProfile } from "#server/better-auth/ownProfile.ts";
import { userKeys } from "#users.ts";

const Profile = query("profile", {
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
	payload: { password: Schema.Redacted(Schema.String) },
	*run({ password }) {
		yield* (yield* AccountDeletion).delete(password);
	},
});

export const Account = defineModule({
	middleware: AuthenticatedUser,
	name: "identity.account",
	operations: [Profile, CopyLink, DeleteAccount],
	wire: identityAccountWire,
});
