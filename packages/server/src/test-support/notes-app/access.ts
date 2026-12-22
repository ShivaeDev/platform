import { Effect, Layer, Schema } from "effect";
import { RpcMiddleware } from "effect/rpc";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import type { Identity } from "@shivaedev/identity/identity.ts";
import { IdentityFailures } from "@shivaedev/identity/middleware.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";
import { accountSubject } from "@shivaedev/identity/subject.ts";

export const ReadNotes = permission("notes.read");
const EditAccount = permission("account.edit");
export const Roles = roleSet(role("member", []), role("reviewer", [ReadNotes.any]), role("owner", [ReadNotes.any, EditAccount.any]));

export class NotYourAccount extends Schema.TaggedError<NotYourAccount>()("NotYourAccount", { account: Schema.String }) {}
export const actsForAccount = accountSubject({
	deny: (account) => new NotYourAccount({ account }),
	permission: EditAccount,
	refusal: NotYourAccount,
});

// The app's own sign-in check only asks who calls; ending a view after a sign-out is left to the host.
export class OwnSignIn extends RpcMiddleware.Service<OwnSignIn, { provides: Identity }>()("@shivaedev/server/test/notes-app/OwnSignIn", {
	error: IdentityFailures,
}) {}
export const ownSignIn = Layer.effect(
	OwnSignIn,
	Effect.map(
		SessionPolicy,
		(policy) =>
			(effect, { headers, rpc }) =>
				effect.pipe(withSessionUser(headers, rpc._tag), Effect.provideService(SessionPolicy, policy)),
	),
);
