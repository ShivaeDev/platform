import { randomUUID } from "node:crypto";
import type { AuthContext } from "better-auth";
import { Effect, Layer, Redacted } from "effect";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { type PasswordUser, UserProvisioning } from "#server/UserProvisioning.ts";

export function betterAuthUserProvisioning(auth: {
	readonly $context: Promise<Pick<AuthContext, "hasPlugin" | "internalAdapter"> & { readonly password: Pick<AuthContext["password"], "hash"> }>;
}) {
	return Layer.succeed(UserProvisioning, {
		createGuest: Effect.fn("Identity.createGuest")(function* (name: string) {
			const context = yield* fromStorage(() => auth.$context);
			if (!context.hasPlugin("anonymous")) {
				return yield* Effect.die(new Error("Name the guests in defineAuth before you create one"));
			}
			const email = `${randomUUID()}@guest.invalid`;
			const { id } = yield* fromStorage(() => context.internalAdapter.createUser({ email, isAnonymous: true, name }, { method: "anonymous" }));
			return { email, emailVerified: false, id, name };
		}),
		findOrCreateUser: Effect.fn("Identity.findOrCreateUser")(function* ({ email, name, password }: PasswordUser) {
			return yield* fromStorage(async () => {
				const context = await auth.$context;
				const normalized = email.toLowerCase();
				const existing = await context.internalAdapter.findUserByEmail(normalized);
				if (existing !== null) {
					return { email: existing.user.email, emailVerified: existing.user.emailVerified, id: existing.user.id, name: existing.user.name };
				}
				const user = await context.internalAdapter.createUser({ email: normalized, emailVerified: true, name }, { method: "seed" });
				if (password !== undefined) {
					const hash = await context.password.hash(Redacted.value(password));
					await context.internalAdapter.createAccount({ accountId: user.id, password: hash, providerId: "credential", userId: user.id });
				}
				return { email: user.email, emailVerified: true, id: user.id, name: user.name };
			});
		}),
	});
}
