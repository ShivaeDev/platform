import { type Cause, Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import { cookieSessionResponse } from "#server/better-auth/adapters/cookieSessionResponse.ts";
import type { HookRefusal } from "#server/better-auth/adapters/hookRuntime.ts";
import { phoneAnswer, withProof } from "#server/better-auth/adapters/phoneSignIn.ts";
import { hasSessionCookie, sessionHeaders } from "#server/better-auth/bearerSessions.ts";
import { sessionPermissions } from "#server/better-auth/sessionPermissions.ts";

export interface MountedAuth {
	readonly $context: Promise<{
		readonly authCookies: { readonly sessionToken: { readonly name: string } };
		readonly createAuthCookie: (name: string) => { readonly name: string };
	}>;
	readonly handler: (request: Request) => Promise<Response>;
}
export interface MountRouteOptions {
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly roles?: RoleSet | undefined;
	readonly runRequest: <A>(request: (signal: AbortSignal) => Promise<A>) => Effect.Effect<A, Cause.UnknownError | HookRefusal>;
}
function replacesSession(request: Request, reply: Response, native: boolean) {
	return (
		native
		&& reply.status < 400
		&& reply.headers.has("set-auth-token")
		&& request.headers.has("authorization")
		&& /^\/api\/auth\/(?:callback|sign-in)\//u.test(new URL(request.url).pathname)
	);
}
async function providerResponse(auth: MountedAuth, web: Request, options: MountRouteOptions) {
	if (options.nativeOrigins === undefined) {
		return auth.handler(web);
	}
	const { authCookies, createAuthCookie } = await auth.$context;
	const cookieName = authCookies.sessionToken.name;
	const stateCookie = createAuthCookie("state").name;
	const origin = web.headers.get("origin") ?? "";
	const native = options.nativeOrigins.includes(origin) && !hasSessionCookie(web.headers, cookieName);
	const known = sessionHeaders(web.headers, cookieName);
	const headers = native ? withProof(known, stateCookie) : known;
	const request = new Request(web, { headers });
	const reply = await auth.handler(request);
	if (replacesSession(request, reply, native)) {
		const leaving = new Headers(known);
		leaving.set("content-type", "application/json");
		const revoked = await auth.handler(new Request(new URL("/api/auth/sign-out", web.url), { body: "{}", headers: leaving, method: "POST" }));
		await revoked.body?.cancel();
		if (!revoked.ok) {
			throw new Error("Session replacement failed");
		}
	}
	return native ? phoneAnswer(reply, stateCookie, origin) : cookieSessionResponse(reply);
}
export const response = Effect.fnUntraced(function* (auth: MountedAuth, web: Request, options: MountRouteOptions) {
	const sessionRequest = options.roles !== undefined && new URL(web.url).pathname === "/api/auth/get-session";
	const reply = yield* options
		.runRequest((signal) => providerResponse(auth, new Request(web, { signal }), options))
		.pipe(
			Effect.catchTag("HookRefusal", ({ broken, code, message }) =>
				Effect.succeed<Response>(Response.json({ code, message }, { status: HttpStatus.fromLiteral(broken ? "ServiceUnavailable" : "Forbidden") })),
			),
		);
	return sessionRequest && reply.ok && options.roles !== undefined ? yield* sessionPermissions(reply, options.roles) : reply;
});
