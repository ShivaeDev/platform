import { twoFactor } from "better-auth/plugins";
import { type Config, Context, Effect, Layer, Ref } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Migrator } from "effect/sql";
import { PhoneCount } from "@shivaedev/contract/PhoneCount.ts";
import type { AuthDeclaration, DeclaredOptions, RoleAuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import type { AppJob } from "@shivaedev/server/AppJob.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { storyMigration } from "@shivaedev/test-kits/host/storyMigration.ts";
import { signedInUser, storyAuth } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { Access } from "#test/Access.ts";
import { appAuth } from "#test/appAuth.ts";
import { Departures, deskDeparture, notesDeparture } from "#test/departures.ts";
import { Handover } from "#test/Handover.ts";
import { Invoices } from "#test/Invoices.ts";
import { Notes, notesTable } from "#test/Notes.ts";
import { postgresLayer } from "#test/postgresLayer.ts";
import { OpenTasks, Tasks } from "#test/Tasks.ts";
import { type Member, TEAM } from "#test/team.ts";

type Role = typeof Access.Role.Type;
export type AppAuth<TOptions extends DeclaredOptions> = AuthDeclaration<TOptions> & RoleAuthDeclaration<Role, TOptions>;

const SESSION_END = new Date("2100-01-01T12:00:00Z");
const SIGNED_UP = new Date("2026-10-20T12:34:56Z");

const documents = HttpRouter.add("GET", "*", Effect.succeed(HttpServerResponse.html("the app")));
const phoneRoute = HttpRouter.use((router) =>
	Effect.flatMap(PhoneCount, (count) => router.add("GET", "/phone", Effect.as(count("Android 8, page of 2026-12-24"), HttpServerResponse.empty()))),
);

interface Office {
	readonly departures: Departures["Service"];
	readonly tasks: Ref.Ref<readonly string[]>;
}

interface OfficeJobs<TJob extends AppJob = never> {
	readonly jobs?: { readonly runIn: "web" | "worker"; readonly services?: Layer.Layer<never, Config.ConfigError> };
	readonly registrations: readonly TJob[];
	readonly replacements: Layer.Layer<never>;
}

function mountedAuth<TOptions extends DeclaredOptions>(auth: AppAuth<TOptions>) {
	return { ...auth, options: { ...auth.options, plugins: [...(auth.options.plugins ?? []), twoFactor()] } };
}

function officeApp<TOptions extends DeclaredOptions, const TJob extends AppJob>(
	auth: AppAuth<TOptions>,
	office: Office,
	{ jobs = { runIn: "worker" }, registrations, replacements }: OfficeJobs<TJob>,
) {
	return {
		auth: mountedAuth(auth),
		database: {},
		jobs,
		modules: appModules([
			{
				admin: [Tasks, Handover],
				jobs: registrations,
				migrations: {
					loader: Migrator.fromRecord({ "0001_notes": notesTable, "0002_accounts": Effect.scoped(migrateBetterAuth(mountedAuth(auth))) }),
				},
				name: "office",
				ports: Layer.succeed(Departures, office.departures),
				services: Layer.mergeAll(Layer.succeed(OpenTasks, office.tasks), Notes.layer),
			},
			{ module: Invoices },
			notesDeparture,
			deskDeparture,
		]),
		replacements,
	} satisfies AppDescription;
}

export const startHost = Effect.fnUntraced(function* <TOptions extends DeclaredOptions, TJob extends AppJob = never>(
	auth: AppAuth<TOptions>,
	jobs: OfficeJobs<TJob> = { registrations: [], replacements: Layer.empty },
) {
	const tasks = yield* Ref.make<readonly string[]>([]);
	const departures: Departures["Service"] = { clearedDesks: [], deskLocked: false, notesGoTo: undefined };
	const app = officeApp(auth, { departures, tasks }, jobs);
	const mounted = mountedAuth(auth);
	const web = Effect.map(betterAuthMount(mounted), ({ routes, sessions }) => ({
		routes: Layer.mergeAll(routes, phoneRoute, documents),
		sessions,
	}));
	yield* storyMigration(app, (yield* PostgresTestDatabase).url);
	const { baseUrl: url, context, logs } = yield* startedHost(app, web);
	const signedIn = yield* storyAuth(mounted, { origin: url });
	const { adapter, internalAdapter: accounts } = yield* Effect.promise(() => signedIn.$context);
	// The user list is ordered by id, so each person's id is their name. A story's clock starts at 1970 while Better Auth reads the wall clock, so no session may end by time.
	const join = Effect.fnUntraced(function* (name: string, role: Role) {
		const id = name.toLowerCase();
		const joined = yield* signedInUser(signedIn, { createdAt: SIGNED_UP, email: `${id}@app.test`, id, name, role });
		yield* Effect.promise(() => accounts.updateSession(joined.token, { expiresAt: SESSION_END }));
		return joined;
	});
	const team: Record<Member, Effect.Success<ReturnType<typeof join>>> = yield* Effect.all({
		Ada: join("Ada", TEAM.Ada),
		Audrey: join("Audrey", TEAM.Audrey),
		Bob: join("Bob", TEAM.Bob),
		Otto: join("Otto", TEAM.Otto),
	});
	const visit = Effect.fnUntraced(function* (person: Member, arrives: ReturnType<typeof httpVisitor> = httpVisitor(url)) {
		const browser = yield* arrives;
		yield* browser.seedCookies(team[person].cookies);
		return browser;
	});
	return { accounts, adapter, context, departures, join, logs, tasks, team, url, visit };
});

export type StartedHost = Effect.Success<ReturnType<typeof startHost<DeclaredOptions, never>>>;

// One host serves every story of a file, because these stories read the same team and leave it as it is.
export class AdminHost extends Context.Service<AdminHost, StartedHost>()("@shivaedev/admin/test/AdminHost") {
	static readonly layer = Layer.effect(AdminHost, startHost(appAuth)).pipe(Layer.provide(postgresLayer));
}
