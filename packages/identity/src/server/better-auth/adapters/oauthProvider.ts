import {
	type OAuthClaimExtensionInput,
	type OAuthOptions,
	oauthProvider,
	oauthProviderAuthServerMetadata,
	type Scope,
} from "@better-auth/oauth-provider";
import { APIError, createAuthMiddleware, dispatchAuthEndpoint, getSession } from "better-auth/api";
import { Effect, Schema } from "effect";
import { authRefusals } from "#authRefusal.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import type { ServedPlugin } from "#server/better-auth/servedPlugin.ts";

export type OauthResourceOptions = Omit<OAuthOptions<Scope[]>, "resources" | "clientRegistrationDefaultResources"> & {
	readonly resourcePath: string;
};

async function grantClaims({ ctx, user, client, referenceId }: OAuthClaimExtensionInput) {
	if (!user) {
		return {};
	}
	const consent = await ctx.context.adapter.findOne<{ id: string }>({
		model: "oauthConsent",
		where: [
			{ field: "userId", value: user.id },
			{ field: "clientId", value: client.clientId },
			{ field: "referenceId", value: referenceId ?? null },
		],
	});
	if (consent === null) {
		throw new APIError("BAD_REQUEST", { error: "invalid_grant", "error_description": "Consent is required" });
	}
	return { "grant_id": consent.id };
}

const isGuestSession = Schema.is(Schema.Struct({ user: Schema.Struct({ isAnonymous: Schema.Literal(true) }) }));

// A guest is gone after a day, and a program would then act for nobody. Every token needs a consent, so no consent means no token.
const refuseGuest = {
	handler: createAuthMiddleware(async ({ context, headers }) => {
		// A bearer session becomes readable only after the before hooks, so reading it needs its own dispatch.
		const session = await dispatchAuthEndpoint(getSession(), { asResponse: false, context, headers, query: { disableRefresh: true } });
		if (isGuestSession(session)) {
			throw new APIError("FORBIDDEN", { code: authRefusals.guestNeedsAccount.wire, message: "Connecting a program needs an account of your own" });
		}
	}),
	matcher: ({ path }: { readonly path?: string | undefined }) => path === "/oauth2/public-client-prelogin" || path === "/oauth2/consent",
};

type Provider = ReturnType<typeof oauthProvider>;

function providerOf(resource: string, options: Omit<OauthResourceOptions, "resourcePath">): Provider {
	const provider = oauthProvider({
		...options,
		clientRegistrationDefaultResources: [resource],
		extensions: [...(options.extensions ?? []), { claims: { accessToken: grantClaims } }],
		resources: [resource],
	});
	return { ...provider, hooks: { ...provider.hooks, before: [refuseGuest, ...provider.hooks.before] } };
}

export function betterAuthOauthProvider({ resourcePath, ...options }: OauthResourceOptions): Provider & ServedPlugin<Provider> {
	return { ...providerOf(`http://localhost${resourcePath}`, options), servedFrom: (origin) => providerOf(`${origin}${resourcePath}`, options) };
}

export const oauthAuthorizationMetadata = Effect.fn("Identity.oauthAuthorizationMetadata")(function* (
	auth: { readonly api: { readonly "getOAuthServerConfig": (input: { readonly request: Request; readonly asResponse: false }) => Promise<unknown> } },
	request: Request,
) {
	return yield* fromStorage(() => oauthProviderAuthServerMetadata(auth)(request));
});
