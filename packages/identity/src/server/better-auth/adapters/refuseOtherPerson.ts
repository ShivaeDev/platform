import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { Option, Schema } from "effect";
import { presentSession } from "#server/better-auth/adapters/presentSession.ts";
import { readEmailToken } from "#server/better-auth/emailToken.ts";

const Present = Schema.Struct({ user: Schema.Struct({ email: Schema.String, isAnonymous: Schema.optionalKey(Schema.NullOr(Schema.Boolean)) }) });
const present = Schema.decodeUnknownOption(Present);

async function memberHere(ctx: Parameters<typeof presentSession>[0]) {
	return present(await presentSession(ctx)).pipe(Option.filter(({ user }) => user.isAnonymous !== true));
}

// A link that confirms an account signs its owner in, and Better Auth does that over whoever is signed in already. Anybody could send the link of
// their own account, and the reader would go on in it without noticing. A guest has no account yet, and signing up ends their try.
export const refuseOtherPerson = {
	hooks: {
		before: [
			{
				handler: createAuthMiddleware(async (ctx) => {
					const link = readEmailToken(String(ctx.query?.token)).pipe(Option.filter(({ updateTo }) => updateTo === undefined));
					const reader = await memberHere(ctx);
					if (Option.isSome(link) && Option.isSome(reader) && link.value.email?.toLowerCase() !== reader.value.user.email.toLowerCase()) {
						throw new APIError("UNAUTHORIZED", { code: "INVALID_USER", message: "This link is for another account" });
					}
				}),
				matcher: ({ path }) => path === "/verify-email",
			},
			{
				// A page for everybody has its "Try it" in front of members too, and one press would leave them in an empty account.
				handler: createAuthMiddleware(async (ctx) => {
					if (Option.isSome(await memberHere(ctx))) {
						throw new APIError("BAD_REQUEST", { code: "ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY", message: "Somebody is signed in already" });
					}
				}),
				matcher: ({ path }) => path === "/sign-in/anonymous",
			},
		],
	},
	id: "identity-refuse-other-person",
} satisfies BetterAuthPlugin;
