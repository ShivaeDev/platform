import { type Context, Effect, Layer, Option } from "effect";
import type { RpcMiddleware } from "effect/rpc";
import type { Permission } from "@shivaedev/access/permission.ts";
import { Identity, SessionUser } from "#identity.ts";
import type { IdentityFailures } from "#middleware.ts";
import { decodeSessionUser } from "#server/decodeSessionUser.ts";
import { recheckEachUpdate } from "#server/recheckEachUpdate.ts";
import { requirePermission } from "#server/requirePermission.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { resolveSession, withSessionUser } from "#server/session.ts";

export function permissionLayer<TMiddleware>(
	middleware: Context.Key<TMiddleware, RpcMiddleware.RpcMiddleware<Identity | SessionUser, IdentityFailures, never>> & {
		readonly permission: Permission;
	},
) {
	const check = requirePermission(middleware.permission);
	return Layer.effect(
		middleware,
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
