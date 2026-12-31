import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import type { Duration } from "effect";
import { Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { countAttempt } from "@shivaedev/rate-limit/rateLimit.ts";
import type { hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import { presentSession } from "#server/better-auth/adapters/presentSession.ts";

const asker = Schema.decodeUnknownOption(Schema.Struct({ user: Schema.Struct({ id: Schema.String }) }));

export function newAddressKey(userId: string) {
	return `identity:new-address:${userId}`;
}

function countAsk(userId: string, window: Duration.Input) {
	return countAttempt({ key: newAddressKey(userId), per: 1, window }).pipe(
		Effect.catchTags({ SqlError: Effect.die, TooManyRequests: ({ message }) => Effect.fail({ code: "RATE_LIMITED", message }) }),
	);
}

// Somebody who corrects a mistyped address must not be told that a mail is on its way while only the one for the mistyped address is. It counts
// before Better Auth looks the address up, so the refusal says nothing about who has an account.
export const newAddressLimit = Effect.fnUntraced(function* <R>(
	window: Duration.Input,
	{ runHook }: Pick<Effect.Success<ReturnType<typeof hookRuntime<R>>>, "runHook">,
) {
	const sql = yield* SqlClient.SqlClient;
	return {
		hooks: {
			before: [
				{
					handler: createAuthMiddleware(async (ctx) => {
						const person = asker(await presentSession(ctx));
						if (Option.isSome(person)) {
							await runHook(() => Effect.provideService(countAsk(person.value.user.id, window), SqlClient.SqlClient, sql), ctx.request?.signal);
						}
					}),
					matcher: ({ path }) => path === "/change-email",
				},
			],
		},
		id: "identity-new-address-limit",
	} satisfies BetterAuthPlugin;
});
