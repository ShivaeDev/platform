import { type BetterAuthOptions, betterAuth } from "better-auth";
import { Effect } from "effect";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";

export const acquireAuth = Effect.fnUntraced(function* <TOptions extends BetterAuthOptions>(options: TOptions) {
	const auth = betterAuth({
		...options,
		advanced: { ...options.advanced, database: { joins: true, ...options.advanced?.database } },
	});
	yield* fromStorage(async () => {
		await (await auth.$context).checkSchema?.();
	}).pipe(Effect.uninterruptible);
	return auth;
});
