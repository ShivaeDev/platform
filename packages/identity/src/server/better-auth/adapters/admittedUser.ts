import type { AuthContext } from "better-auth";
import { Clock, Effect, Option } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import type { Session } from "#server/session.ts";

export interface AdmittingAuth {
	readonly admitsUser: (userId: string) => Effect.Effect<boolean, AuthUnavailable>;
	readonly auth: {
		readonly $context: Promise<{ readonly internalAdapter: Pick<AuthContext["internalAdapter"], "findAccounts" | "findUserById"> }>;
	};
}

// The person that a program acts for, or nobody while they are banned, not admitted or gone.
export function admittedUser({ admitsUser, auth }: AdmittingAuth) {
	return Effect.fn("Identity.admittedUser")(function* (userId: string) {
		const now = yield* Clock.currentTimeMillis;
		const user = yield* fromStorage(async () => (await auth.$context).internalAdapter.findUserById(userId));
		if (user === null) {
			return Option.none();
		}
		const banExpires: unknown = Reflect.get(user, "banExpires");
		const banned = Reflect.get(user, "banned") === true && !(banExpires instanceof Date && banExpires.getTime() < now);
		if (banned || !(yield* admitsUser(user.id))) {
			return Option.none();
		}
		const role: unknown = Reflect.get(user, "role");
		return Option.some<Session>({
			linkedAccounts: fromStorage(async () => (await auth.$context).internalAdapter.findAccounts(user.id)),
			user: {
				email: user.email,
				emailVerified: user.emailVerified,
				id: user.id,
				name: user.name,
				...(typeof role === "string" ? { role } : {}),
			},
		});
	});
}
