import type { BetterAuthOptions } from "better-auth";

type SessionCreateBefore = NonNullable<NonNullable<NonNullable<NonNullable<BetterAuthOptions["databaseHooks"]>["session"]>["create"]>["before"]>;

// Runs a check of the mount before a session exists and after the app's own hook, which may refuse it or name another user.
export function beforeSession<TOptions extends BetterAuthOptions>(
	options: TOptions,
	check: (userId: string, signal: AbortSignal | undefined) => Promise<void>,
): TOptions {
	const session = options.databaseHooks?.session;
	const before: SessionCreateBefore = async (created, endpoint) => {
		const own = await session?.create?.before?.(created, endpoint);
		if (own === false) {
			return own;
		}
		const userId = typeof own === "object" && typeof own.data.userId === "string" ? own.data.userId : created.userId;
		await check(userId, endpoint?.request?.signal);
		return own;
	};
	return { ...options, databaseHooks: { ...options.databaseHooks, session: { ...session, create: { ...session?.create, before } } } };
}
