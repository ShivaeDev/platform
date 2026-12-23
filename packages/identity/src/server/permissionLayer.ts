import { Effect, Layer, Option } from "effect";
import type { RpcMiddleware } from "effect/rpc";
import type { Permission } from "@shivaedev/access/permission.ts";
import { Identity, SessionUser } from "#identity.ts";
import type { IdentityFailures } from "#middleware.ts";
import { permissionMiddleware } from "#permissionMiddleware.ts";
import { decodeSessionUser } from "#server/decodeSessionUser.ts";
import { recheckEachUpdate } from "#server/recheckEachUpdate.ts";
import { requirePermission } from "#server/requirePermission.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { resolveSession, withSessionUser } from "#server/session.ts";

export function permissionLayer<const TName extends string, const TStrength extends Permission["strength"]>(permission: {
	readonly name: TName;
	readonly strength: TStrength;
}) {
	const check = requirePermission(permission);
	return Layer.effect(
		permissionMiddleware(permission),
		Effect.map(SessionPolicy, (policy) => {
			const guard: RpcMiddleware.RpcMiddleware<Identity | SessionUser, IdentityFailures, never> = (effect, { headers, rpc }) => {
				const lookup = Effect.tap(resolveSession(headers, rpc._tag), (session) =>
					Option.isSome(session)
						? Effect.flatMap(decodeSessionUser(session.value.user), (user) => Effect.provideService(check, SessionUser, user))
						: Effect.void,
				);
				return effect.pipe(
					(invocation) => Effect.flatMap(Identity, ({ id }) => invocation.pipe(recheckEachUpdate(rpc, id, lookup))),
					(invocation) => Effect.andThen(check, invocation),
					withSessionUser(headers, rpc._tag),
					Effect.provideService(SessionPolicy, policy),
				);
			};
			return guard;
		}),
	);
}
