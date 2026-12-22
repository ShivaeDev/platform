import type { BetterAuthOptions } from "better-auth";
import { deleteGrants, type GrantStorage } from "#server/better-auth/adapters/oauthGrants.ts";

// Whoever knew the old password may have connected a client with it, so a reset that ends the sessions ends the clients too.
export function disconnectOnReset<TOptions extends BetterAuthOptions>(options: TOptions, storage: () => Promise<GrantStorage>): TOptions {
	const { emailAndPassword, plugins } = options;
	if (emailAndPassword?.revokeSessionsOnPasswordReset === false || plugins?.some(({ id }) => id === "oauth-provider") !== true) {
		return options;
	}
	return {
		...options,
		emailAndPassword: {
			...emailAndPassword,
			enabled: emailAndPassword?.enabled ?? false,
			onPasswordReset: async (data, request) => {
				await deleteGrants(await storage(), data.user.id);
				await emailAndPassword?.onPasswordReset?.(data, request);
			},
		},
	};
}
