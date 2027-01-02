import { Cause, DateTime, type Duration, Effect, Exit, Layer, Schema, type Scope } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { Migrator, SqlClient } from "effect/sql";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appTestDatabase } from "#host/appTestDatabase.ts";
import { type StartedHostOptions, startedHost } from "#host/started.ts";

type Services = Layer.Layer<never, never, SqlClient.SqlClient>;

const Letter = defineQueue({ name: "letters.send", schema: Schema.Struct({ to: Schema.String }) });
const sentLetters = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table sent_letters (recipient text not null)`;
});

const reportsSent = SqlClient.SqlClient.use((sql) => sql<{ recipient: string }>`select recipient from sent_letters`).pipe(
	Effect.flatMap((sent) => Effect.logInfo(`sent to ${sent.map(({ recipient }) => recipient).join()}`)),
);

const sendLetter = Letter.handle(({ to }) => SqlClient.SqlClient.use((sql) => sql`insert into sent_letters (recipient) values (${to})`));

const auth = defineAuth({ options: { logger: { disabled: true } } });

function appWith(services: Services, handsOver = false) {
	return {
		auth,
		database: {},
		jobs: { runIn: "web" },
		modules: appModules([
			{
				jobs: [sendLetter],
				migrations: { loader: Migrator.fromRecord({ "0001_sent_letters": sentLetters, "0002_accounts": Effect.scoped(migrateBetterAuth(auth)) }) },
				name: "letters",
				services,
				...(handsOver ? { beforeAccountDeletion: () => Effect.void } : {}),
			},
		]),
	} as const satisfies AppDescription;
}

export const app = appWith(Layer.empty);

const web = Effect.map(betterAuthMount(auth), ({ routes, sessions }) => ({
	routes: Layer.mergeAll(
		routes,
		HttpRouter.add(
			"POST",
			"/letters/:to",
			Effect.gen(function* () {
				const { to = "nobody" } = yield* HttpRouter.params;
				yield* Letter.enqueue({ to });
				return HttpServerResponse.empty();
			}),
		),
		HttpRouter.add(
			"GET",
			"/address",
			Effect.gen(function* () {
				const { headers } = yield* HttpServerRequest.HttpServerRequest;
				return yield* HttpServerResponse.json({ asked: headers["x-forwarded-host"], publicUrl: (yield* publicOrigin).origin });
			}),
		),
	),
	sessions,
}));

interface State {
	handsOver: boolean;
	host?: Effect.Success<ReturnType<typeof start>>;
	options: StartedHostOptions;
	refusal?: string;
	services: Services;
}

function start({ handsOver, options, services }: State) {
	return startedHost(appWith(services, handsOver), web, options);
}

export const letters = storyKit({
	...appTestDatabase(app),
	after: {
		*configured(state) {
			const exit = yield* Effect.exit(start(state));
			if (Exit.isSuccess(exit)) {
				state.host = exit.value;
			} else {
				state.refusal = Cause.pretty(exit.cause);
			}
		},
	},
	create: (): Effect.Effect<State, never, Scope.Scope> => Effect.succeed({ handsOver: false, options: {}, services: Layer.empty }),
	inspect: ({ host, options, refusal }) => ({ baseUrl: host?.baseUrl, options, refusal }),
	name: "letters",
	stages: ["configured"],
	verbs: ({ host, refusal }, story) => {
		const visiting = Effect.fnUntraced(function* (path: string, method: string) {
			const visitor = yield* host?.visitor() ?? Effect.die(`The app did not start: ${refusal}`);
			return yield* visitor.request(path, { method });
		});
		return {
			addressSeen: Effect.fnUntraced(function* () {
				story.tell("a visitor asks the app at which address it is");
				const response = yield* visiting("/address", "GET");
				return yield* Effect.promise(() => response.json());
			}),
			jobsFinish: () => {
				story.tell("the jobs finish");
				return host?.jobs.runUntilIdle() ?? Effect.die("The app did not start");
			},
			refusal: () => Effect.sync(() => refusal ?? "the app started"),
			sentLogged: Effect.fnUntraced(function* () {
				story.tell("the story runs the app's own report of its sent letters");
				if (host === undefined) {
					return yield* Effect.die("The app did not start");
				}
				yield* reportsSent.pipe(Effect.provideContext(host.context));
				return host.logs.map(({ message }) => message).filter((message) => String(message).startsWith("sent to"));
			}),
			signsInTwice: Effect.fnUntraced(function* (name: string) {
				if (host === undefined) {
					return yield* Effect.die("The app did not start");
				}
				story.tell(`the kit asks for ${name} twice`);
				const people = [yield* host.signedIn(name), yield* host.signedIn(name)];
				return people.map(({ user }) => user.id);
			}),
			staysSignedIn: Effect.fnUntraced(function* (name: string, duration: Duration.Input) {
				if (host === undefined) {
					return yield* Effect.die("The app did not start");
				}
				const person = yield* host.signedIn(name);
				story.tell(`${name} signs in, and ${duration} pass`);
				yield* host.timePasses(duration);
				const response = yield* person.request("/api/auth/get-session");
				const session: { readonly user: { readonly name: string } } | null = yield* Effect.promise(() => response.json());
				return { now: yield* DateTime.now, signedIn: session?.user.name };
			}),
			writesForNextWeek: (name: string) => {
				story.tell(`the app puts a letter to ${name} aside until next week`);
				return host === undefined
					? Effect.die("The app did not start")
					: Letter.enqueue({ to: name }, { startAfter: 604_800 }).pipe(Effect.provideContext(host.context));
			},
			writesTo: (name: string) => {
				story.tell(`a visitor writes to ${name}`);
				return visiting(`/letters/${name}`, "POST");
			},
		};
	},
});

export const behindProxy = letters.trait("configured", "the app runs behind a proxy", (state) => {
	state.options = { ...state.options, behindProxy: true };
});

export function without(setting: string) {
	return letters.trait("configured", `${setting} is not set`, (state) => {
		state.options = { ...state.options, env: { [setting]: undefined } };
	});
}

export function keepsRows(line: string, { layer }: { readonly layer: Services }) {
	return letters.trait("configured", `the app keeps ${line}`, (state) => {
		state.services = layer;
	});
}

export function table(statement: string) {
	return letters.trait("configured", statement, () => SqlClient.SqlClient.use((sql) => sql.unsafe(statement)));
}

export const saysWhatBecomesOfIt = letters.trait("configured", "the app says what happens before an account is deleted", (state) => {
	state.handsOver = true;
});
