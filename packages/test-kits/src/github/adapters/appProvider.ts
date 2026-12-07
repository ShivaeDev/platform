import { Clock, Duration, Effect, Option, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { FakeHttpRequest } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { AppJwt, githubAppCredentials } from "#github/adapters/credentials.ts";
import type { GitHubAppAccess, GitHubTokenRequest } from "#github/fake.ts";

export interface AppProviderOptions {
	readonly installations?: readonly number[] | undefined;
	readonly prefix: string;
	readonly suspended?: readonly number[] | undefined;
	readonly tokenLifetime?: Duration.Input | undefined;
}

const DOCUMENTATION = "https://docs.github.com/rest/apps/apps#create-an-installation-access-token-for-an-app";
const TokenScope = Schema.fromJsonString(
	Schema.Struct({
		permissions: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
		repositories: Schema.optionalKey(Schema.Array(Schema.String)),
		repositoryIds: Schema.optionalKey(Schema.Array(Schema.Number)),
	}).pipe(Schema.encodeKeys({ repositoryIds: "repository_ids" })),
);

function refusal(status: number, message: string) {
	return { body: { "documentation_url": DOCUMENTATION, message, status: String(status) }, status };
}

export const appProvider = Effect.fnUntraced(function* (credentials: ReturnType<typeof githubAppCredentials>, options: AppProviderOptions) {
	const clock = yield* Clock.Clock;
	const lifetime = Duration.toMillis(options.tokenLifetime ?? "1 hour");
	const installed = options.installations === undefined ? undefined : new Set([...options.installations, ...(options.suspended ?? [])]);
	const suspended = new Set(options.suspended);
	const state: { exchanges: number; jwts: (AppJwt | undefined)[]; tokenRequests: GitHubTokenRequest[] } = {
		exchanges: 0,
		jwts: [],
		tokenRequests: [],
	};
	const tokens = new Map<string, number>();
	const access: GitHubAppAccess = {
		appRequest: (request) => {
			const jwt = credentials.appJwtOf(request.headers.authorization, clock.currentTimeMillisUnsafe());
			state.jwts.push(jwt);
			return credentials.signedByApp(jwt);
		},
		installationOf: (request) => tokens.get(request.headers.authorization ?? ""),
		installationToken: (request) => tokens.has(request.headers.authorization ?? ""),
	};
	function exchange(request: FakeHttpRequest) {
		const installationId = Number(request.params.installationId);
		const scope = Schema.decodeUnknownOption(TokenScope)(request.body.length === 0 ? "{}" : request.body.toString());
		if (Option.isNone(scope)) {
			return refusal(HttpStatus.fromLiteral("BadRequest"), "Problems parsing JSON");
		}
		if (installed !== undefined && !installed.has(installationId)) {
			state.tokenRequests.push({ installationId, outcome: "not found", ...scope.value });
			return refusal(HttpStatus.fromLiteral("NotFound"), "Not Found");
		}
		if (suspended.has(installationId)) {
			state.tokenRequests.push({ installationId, outcome: "suspended", ...scope.value });
			return refusal(HttpStatus.fromLiteral("Forbidden"), "This installation has been suspended");
		}
		state.tokenRequests.push({ installationId, outcome: "issued", ...scope.value });
		state.exchanges += 1;
		const token = `${credentials.tokenPrefix}-${state.exchanges}`;
		tokens.set(`Bearer ${token}`, installationId);
		return {
			body: { "expires_at": new Date(clock.currentTimeMillisUnsafe() + lifetime).toISOString(), token },
			status: HttpStatus.fromLiteral("Created"),
		};
	}
	return {
		access,
		state,
		suspend: (installationId: number) => Effect.sync(() => void suspended.add(installationId)),
		token: {
			guard: access.appRequest,
			method: "POST",
			path: `${options.prefix}/app/installations/:installationId/access_tokens`,
			reply: exchange,
		},
		unsuspend: (installationId: number) => Effect.sync(() => void suspended.delete(installationId)),
	};
});
