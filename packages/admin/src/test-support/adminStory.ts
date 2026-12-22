import { Cause, Effect, Exit, Layer, Ref } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type RpcClient, RpcGroup } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { adminPages } from "#server/adminPages.ts";
import { serveAdminPage } from "#server/serveAdminPage.ts";
import { AdminHost } from "#test/AdminHost.ts";
import { answered } from "#test/answers.ts";
import { clientRuntime } from "#test/clientRuntime.ts";
import { firstChange } from "#test/firstChange.ts";
import { HandoverPage } from "#test/HandoverPage.ts";
import { testDatabase } from "#test/postgresLayer.ts";
import { OpenTasks, Tasks } from "#test/Tasks.ts";
import { TasksPage } from "#test/TasksPage.ts";
import type { Person } from "#test/team.ts";
import { UsersPage } from "#users/Page.ts";

const pages = RpcGroup.make().merge(TasksPage.contract, HandoverPage.contract, UsersPage.contract);

const adminEngine = Effect.gen(function* () {
	const host = yield* AdminHost;
	const visitor = Effect.fnUntraced(function* (person: Person) {
		const browser = yield* httpVisitor(host.url);
		if (person !== "the visitor") {
			yield* browser.seedCookies(host.team[person].cookies);
		}
		return browser;
	});
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const ada = yield* visitor("Ada");
	const { api } = makeClient({ tasks: TasksPage.contract }, { protocol: ada.protocol, registry, runtime: yield* clientRuntime });
	return { list: api.tasks.open.query(), live: api.tasks[LiveConnection].status, registry, tasks: host.tasks, visitor };
});

type Pages = RpcClient.FromGroup<typeof pages, RpcClientError>;
type Engine = Effect.Success<typeof adminEngine>;

const nobody = { origin: () => true, provider: { get: () => Effect.succeedNone } };

const REFUSALS = new Map([
	[401, "unauthorized"],
	[403, "forbidden"],
	[404, "not found"],
]);

const open = Effect.fnUntraced(function* (engine: Engine, person: Person, path: string, method: "GET" | "HEAD") {
	const browser = yield* engine.visitor(person);
	const response = yield* browser.request(path, { method });
	const body = yield* Effect.promise(() => response.text());
	const refusal = REFUSALS.get(response.status);
	return { answer: refusal === undefined ? body : `${refusal}${body}`, cached: response.headers.get("cache-control") ?? "as the app says" };
}, Effect.scoped);

const as = Effect.fnUntraced(function* <A, E, R>(engine: Engine, person: Person, ask: (rpc: Pages) => Effect.Effect<A, E, R>) {
	const browser = yield* engine.visitor(person);
	return yield* answered(ask(yield* browser.rpc(pages)));
}, Effect.scoped);

export const adminStory = storyKit({
	create: () => adminEngine,
	layer: AdminHost.layer,
	name: "an app's admin pages",
	runIf: testDatabase,
	stages: ["tasks", "page"],
	verbs: (engine, story) => {
		let before: unknown;
		return {
			closesTask: (person: Person, title: string) => {
				story.tell(`${person} closes the task ${title}`);
				before = engine.registry.get(engine.list);
				return as(engine, person, (rpc) => rpc["admin.tasks.close"]({ title }).pipe(Effect.as("closed")));
			},
			everyone: <A, E, R>(act: (person: Person) => Effect.Effect<A, E, R>) =>
				Effect.all(
					{ Ada: act("Ada"), Audrey: act("Audrey"), Bob: act("Bob"), Otto: act("Otto"), "the visitor": act("the visitor") },
					{ concurrency: "unbounded" },
				),
			followsTasks: (person: Person) => {
				story.tell(`${person} follows the open tasks live`);
				return as(engine, person, (rpc) => firstChange(rpc["admin.tasks.$changes"]({ queries: [{ payload: undefined, query: "open" }] })));
			},
			opens: (person: Person, path: string, method: "GET" | "HEAD" = "GET") => {
				story.tell(`${person} opens ${path}${method === "HEAD" ? " with a HEAD request" : ""}`);
				return open(engine, person, path, method).pipe(Effect.map(({ answer }) => answer));
			},
			opensAndKeeps: (person: Person, path: string, method: "GET" | "HEAD" = "GET") => {
				story.tell(`${person} opens ${path} with ${method}, and the browser reads how long to keep the answer`);
				return open(engine, person, path, method);
			},
			readsHandover: (person: Person) => {
				story.tell(`${person} reads the handover note`);
				return as(engine, person, (rpc) => rpc["admin.handover.note"]());
			},
			readsTasks: (person: Person) => {
				story.tell(`${person} reads the open tasks`);
				return as(engine, person, (rpc) => rpc["admin.tasks.open"]());
			},
			readsUsers: (person: Person) => {
				story.tell(`${person} reads the users`);
				return as(engine, person, (rpc) =>
					Effect.map(rpc["admin.users.list"]({ limit: 20 }), ({ users }) =>
						users.map(({ name }) => name).toSorted((left, right) => left.localeCompare(right)),
					),
				);
			},
			startsWithTheTasksPageTwice: () => {
				story.tell("the app starts with the tasks page registered twice");
				const served = serveAdminPage(TasksPage, Tasks);
				return Layer.build(adminPages(served, served).handlers).pipe(
					Effect.scoped,
					Effect.provide(Layer.mergeAll(Layer.succeed(OpenTasks, engine.tasks), Layer.succeed(SessionPolicy, nobody))),
					Effect.exit,
					Effect.map(Exit.match({ onFailure: (cause) => Cause.pretty(cause).split("\n")[0], onSuccess: () => "started" })),
				);
			},
			tasksOnAdasPage: () => answered(AtomRegistry.getResult(engine.registry, engine.list)),
			untilAdasPageRefreshes: () => {
				story.tell("Ada's open page receives the server's new result");
				return until(
					AtomRegistry.toStream(engine.registry, engine.list),
					(result) => result !== before && AsyncResult.isSuccess(result) && !result.waiting,
					{ name: "refreshed open tasks list" },
				);
			},
		};
	},
});

export function openTasks(...titles: readonly string[]) {
	return adminStory.trait("tasks", `the open tasks are ${titles.join(" and ")}`, ({ tasks }) => Ref.set(tasks, titles));
}

export const adaHasTasksOpen = adminStory.trait("page", "Ada has the tasks page open", function* ({ list, live, registry }) {
	registry.mount(list);
	yield* until(AtomRegistry.toStream(registry, live), (status) => status.connection === "live", { name: "live tasks list" });
	yield* AtomRegistry.getResult(registry, list);
});
