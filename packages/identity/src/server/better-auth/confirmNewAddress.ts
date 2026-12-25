import type { BetterAuthPlugin } from "better-auth";

// Only a link that was sent to the new address changes it on this path, so opening the link proves the address. Better Auth keeps the old address's state.
export const confirmNewAddress = {
	id: "identity-confirm-new-address",
	init: () => ({
		options: {
			databaseHooks: {
				user: {
					update: {
						before: (user, ctx) =>
							Promise.resolve(ctx?.path === "/verify-email" && user.email !== undefined ? { data: { emailVerified: true } } : undefined),
					},
				},
			},
		},
	}),
} satisfies BetterAuthPlugin;
