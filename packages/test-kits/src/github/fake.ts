import { type Duration, Effect } from "effect";
import { type FakeHttpRequest, type FakeHttpRoute, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { appProvider } from "#github/adapters/appProvider.ts";
import { githubAppCredentials } from "#github/adapters/credentials.ts";
import { webhookDelivery } from "#github/webhookDelivery.ts";

export interface GitHubAppAccess {
	readonly appRequest: (request: FakeHttpRequest) => boolean;
	readonly installationOf: (request: FakeHttpRequest) => number | undefined;
	readonly installationToken: (request: FakeHttpRequest) => boolean;
	readonly scopeOf: (request: FakeHttpRequest) => GitHubTokenScope | undefined;
}

export interface GitHubTokenScope {
	readonly permissions?: Readonly<Record<string, string>>;
	readonly repositories?: readonly string[];
	readonly repositoryIds?: readonly number[];
}

export interface GitHubTokenRequest extends GitHubTokenScope {
	readonly installationId: number;
	readonly outcome: "issued" | "not found" | "suspended";
}

export const fakeGitHubApp = Effect.fnUntraced(function* (
	options: {
		readonly credentials?: ReturnType<typeof githubAppCredentials>;
		readonly installations?: readonly number[];
		readonly prefix?: string;
		readonly routes?: (access: GitHubAppAccess) => Readonly<Record<string, FakeHttpRoute>>;
		readonly suspended?: readonly number[];
		readonly tokenLifetime?: Duration.Input;
	} = {},
) {
	const credentials = options.credentials ?? githubAppCredentials();
	const { access, revoke, setTokenLifetime, state, suspend, token, unsuspend } = yield* appProvider(credentials, {
		installations: options.installations,
		prefix: options.prefix ?? "",
		suspended: options.suspended,
		tokenLifetime: options.tokenLifetime,
	});
	const server = yield* fakeHttpService({
		routes: {
			token,
			...options.routes?.(access),
		},
	});
	return {
		credentials,
		deliverWebhook: webhookDelivery(credentials.webhookSignature),
		revoke,
		server,
		setTokenLifetime,
		state,
		suspend,
		unsuspend,
	};
});
