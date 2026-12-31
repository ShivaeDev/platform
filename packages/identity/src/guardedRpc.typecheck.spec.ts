import { Effect, Layer, Option, Schema } from "effect";
import { Rpc, RpcGroup, RpcTest } from "effect/rpc";
import { expectTypeOf } from "vitest";
import type { MissingReadPolicy, QueryReadDenied } from "@shivaedev/contract/readPolicyErrors.ts";
import type { AuthUnavailable, Forbidden, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { Identity, OptionalIdentity, RequestId } from "#identity.ts";
import { AuthenticatedUser, RequestTracing } from "#middleware.ts";
import { authenticatedUserLayer } from "#server/authenticatedUserLayer.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import type { SessionProvider } from "#server/session.ts";
import { requestTracingLayer } from "#server/tracing.ts";
import { trustedOrigins } from "#server/trustedOrigins.ts";

const Guarded = RpcGroup.make(Rpc.make("Mine", { error: NotFound, success: Schema.String }))
	.middleware(AuthenticatedUser)
	.middleware(RequestTracing);
const Open = RpcGroup.make(Rpc.make("Mine", { success: Schema.String }));

const Handlers = Guarded.toLayer({
	Mine: () => Effect.map(Effect.all([Identity, RequestId]), ([identity, requestId]) => `${identity.id}${requestId}`),
});

const handlersWithout: Layer.Layer<never> = Handlers;
// @ts-expect-error Identity is only provided to RPCs guarded by AuthenticatedUser.
const unguarded: Layer.Layer<never> = Open.toLayer({ Mine: () => Effect.map(Identity, (identity) => identity.id) });
// @ts-expect-error AuthenticatedUser provides Identity, not OptionalIdentity.
const optional: Layer.Layer<never> = Guarded.toLayer({ Mine: () => Effect.map(OptionalIdentity, () => "") });
void [handlersWithout, unguarded, optional];

Effect.gen(function* () {
	const client = yield* RpcTest.makeClient(Guarded);
	const failure = yield* Effect.flip(client.Mine());
	expectTypeOf(failure).toEqualTypeOf<NotFound | Unauthorized | AuthUnavailable | Forbidden | MissingReadPolicy | QueryReadDenied>();
}).pipe(
	Effect.provide(Handlers),
	Effect.provide(
		authenticatedUserLayer().pipe(
			Layer.provide(
				Layer.succeed(SessionPolicy, {
					origin: trustedOrigins({ allow: [], missing: "reject" }),
					provider: {
						get: () => Effect.succeed(Option.some({ user: { email: "typed@app.test", emailVerified: true, id: "typed", name: "Typed" } })),
					},
				}),
			),
		),
	),
	Effect.provide(requestTracingLayer()),
	Effect.scoped,
);

// @ts-expect-error A session carries the profile of its user.
const withoutProfile: SessionProvider = { get: () => Effect.succeed(Option.some({ user: { id: "typed" } })) };
void withoutProfile;
// @ts-expect-error The missing-Origin decision has no default.
trustedOrigins({ allow: [] });
