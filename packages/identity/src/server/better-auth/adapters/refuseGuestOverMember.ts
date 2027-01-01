import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { Option } from "effect";
import { memberHere } from "#server/better-auth/adapters/memberHere.ts";

// A page for everybody has its "Try it" in front of members too, and one press would leave them in an empty account.
export const refuseGuestOverMember = {
	hooks: {
		before: [
			{
				handler: createAuthMiddleware(async (ctx) => {
					if (Option.isSome(await memberHere(ctx))) {
						throw new APIError("BAD_REQUEST", { code: "ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY", message: "Somebody is signed in already" });
					}
				}),
				matcher: ({ path }) => path === "/sign-in/anonymous",
			},
		],
	},
	id: "identity-refuse-guest-over-member",
} satisfies BetterAuthPlugin;
