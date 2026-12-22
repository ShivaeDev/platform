import { Effect, Layer } from "effect";
import { RpcMiddleware } from "effect/rpc";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import type { Identity } from "@shivaedev/identity/identity.ts";
import { IdentityFailures } from "@shivaedev/identity/middleware.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";

export const ReadNotes = permission("notes.read");
export const Roles = roleSet(role("member", []), role("reviewer", [ReadNotes.any]), role("owner", [ReadNotes.any]));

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
