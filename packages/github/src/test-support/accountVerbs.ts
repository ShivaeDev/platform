import { Effect, Layer, Redacted, Schema, Stream } from "effect";
import { GitHubApp } from "#app/service.ts";
import { GitHub } from "#github/service.ts";
import type { InstallationScope } from "#githubApp.ts";
import { app, type Caller } from "#test/callers.ts";
import { calls } from "#test/calls.ts";
import type { Acting, Engine } from "#test/engine.ts";
import { credentials } from "#test/fakeGitHub.ts";
import { verifyWebhook } from "#verifyWebhook.ts";

const Repositories = Schema.Struct({ repositories: Schema.Array(Schema.Struct({ name: Schema.String })) });
const Installations = Schema.Array(Schema.Struct({ account: Schema.Struct({ login: Schema.String }) }));
const AppRecord = Schema.Struct({ slug: Schema.String });
const Delivery = Schema.Struct({ action: Schema.String });
const INSTALLATIONS = { alice: 7, bob: 8 };

export type Person = keyof typeof INSTALLATIONS;

export interface SignedDelivery {
	readonly body: string;
	readonly secret?: string;
	readonly signature: string | undefined;
}

export function accountVerbs({ installations, jwts, revoke, url }: Engine, { attempt, withClient }: Acting, tell: (line: string) => void) {
	function inApplication<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return Effect.flatMap(installations, (context) => Effect.provide(effect, context));
	}
	return {
		appId: () => attempt("the App tells its own number", inApplication(Effect.flatMap(GitHubApp, (service) => service.appId()))),
		jwts: () => Effect.sync(() => jwts),
		listInstallations: () =>
			withClient("the App lists its installations", (client) =>
				client.list("/app/installations").pipe(
					Effect.flatMap((pages) =>
						pages.pipe(
							Stream.mapEffect((page) => page.decode(Installations)),
							Stream.flattenIterable,
							Stream.map(({ account }) => account.login),
							Stream.runCollect,
						),
					),
				),
			),
		readApp: () =>
			withClient("the App reads its own record", (client) =>
				client.read("/app").pipe(
					Effect.flatMap((response) => response.decode(AppRecord)),
					Effect.map(({ slug }) => slug),
				),
			),
		readAs: (name: string, caller: Caller) =>
			attempt(`${name} reads pull request 1`, Effect.flatMap(GitHub, calls.read).pipe(Effect.provide(caller(url)))),
		readRepositories: (person: Person, scope?: InstallationScope) =>
			attempt(
				`${person}'s installation reads its repositories${scope === undefined ? "" : ` as ${JSON.stringify(scope)}`}`,
				Effect.flatMap(GitHubApp, (service) => service.installation(INSTALLATIONS[person], scope === undefined ? undefined : { scope })).pipe(
					Effect.flatMap((client) => client.read("/installation/repositories")),
					Effect.flatMap((response) => response.decode(Repositories)),
					Effect.map(({ repositories }) => repositories.map(({ name }) => name)),
					inApplication,
				),
			),
		receive: ({ body, secret = credentials.webhookSecret, signature }: SignedDelivery) =>
			attempt("the application checks and decodes a delivery", verifyWebhook(Buffer.from(body), signature, Redacted.make(secret), Delivery)),
		receiveUnread: ({ body, secret = credentials.webhookSecret, signature }: SignedDelivery) =>
			attempt(
				"the application checks a delivery without decoding it",
				verifyWebhook(Buffer.from(body), signature, Redacted.make(secret)).pipe(Effect.as("signed by GitHub")),
			),
		revoke: (person: Person) =>
			Effect.suspend(() => {
				tell(`GitHub revokes ${person}'s tokens`);
				return revoke(INSTALLATIONS[person]);
			}),
		start: (variables: Readonly<Record<string, string>>) =>
			attempt(`an App with ${Object.keys(variables).join(", ")} starts`, Layer.build(app(variables)(url)).pipe(Effect.as("started"), Effect.scoped)),
	};
}
