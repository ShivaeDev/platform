import { DateTime, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Overview } from "#generated/Overview.ts";
import { Invoices } from "#generated/test-support/Invoices.ts";
import { Users } from "#generated/Users.ts";
import { startHost } from "#test/AdminHost.ts";
import { announcedAfter } from "#test/announcedAfter.ts";
import { answered } from "#test/answers.ts";
import { guestAuth } from "#test/appAuth.ts";
import { drawnBy } from "#test/drawnBy.ts";
import { firstChange } from "#test/firstChange.ts";
import type { OpenPage } from "#test/openAdminPage.ts";
import { openTeamPage } from "#test/openTeamPage.ts";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import { regionOf } from "#test/regionOf.ts";
import type { Member } from "#test/team.ts";
import { usageKeys } from "#usage/keys.ts";

type Cookies = Effect.Success<ReturnType<typeof startHost>>["team"][Member]["cookies"];

const Counted = Schema.Struct({ amount: Schema.Finite, name: Schema.String });

const usageEngine = Effect.gen(function* () {
	const host = yield* startHost(guestAuth);
	const announced = yield* announcedAfter(host.context, usageKeys.list);
	return {
		...host,
		// The host counts a use up to five seconds after it has answered.
		countedOnce: <A, E, R>(use: Effect.Effect<A, E, R>) => announced(Effect.tap(use, TestClock.adjust("5 seconds"))),
		newcomers: new Map<string, Cookies>(),
		open: new Map<Member, OpenPage>(),
		sql: yield* SqlClient.SqlClient,
	};
});
type Engine = Effect.Success<typeof usageEngine>;

const prints = Effect.fnUntraced(function* (engine: Engine, cookies: Cookies) {
	const browser = yield* httpVisitor(engine.url);
	yield* browser.seedCookies(cookies);
	const rpc = yield* browser.rpc(Invoices);
	yield* engine.countedOnce(rpc["invoices.print"]({ customer: "Miller" }));
}, Effect.scoped);

function pageOf({ open }: Engine, person: Member) {
	const page = open.get(person);
	if (page === undefined) {
		throw new Error(`${person} has no page open`);
	}
	return page;
}

const lastDay = Effect.fnUntraced(function* ({ container, driver }: OpenPage, chart: string) {
	if (drawnBy === "react") {
		return regionOf(container, chart)?.querySelector("li:last-child")?.textContent;
	}
	yield* driver.pressKey({ name: chart, role: "slider" }, "End");
	return regionOf(container, chart)?.querySelector("[role=slider]")?.getAttribute("aria-valuetext");
});

export const usageStory = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => usageEngine,
	layer: postgresLayer,
	name: "what people use, as the host counts it",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => {
		function reads<A, E>(read: Effect.Effect<A, E, SqlClient.SqlClient>) {
			return Effect.provideService(read, SqlClient.SqlClient, engine.sql);
		}
		return {
			countedFor: (person: Member) =>
				reads(readSql(Counted)`select name, amount from app_usage where person_id = ${engine.team[person].user.id} order by name collate "C"`),
			countedInAll: () =>
				reads(readSql(Schema.Struct({ ...Counted.fields, people: Schema.Int }))`
				select name, sum(amount) as amount, max(people) as people from app_usage_days group by name order by name collate "C"`),
			daysPass: (days: number) => {
				story.tell(`${days} days pass`);
				return TestClock.adjust(`${days} days`);
			},
			deletes: Effect.fnUntraced(function* (person: Member, other: Member) {
				story.tell(`${person} deletes ${other}'s account`);
				yield* (yield* (yield* engine.visit(person)).rpc(Users))["admin.users.delete"]({ userId: engine.team[other].user.id });
			}, Effect.scoped),
			figures: (person: Member) =>
				Effect.sync(() =>
					Object.fromEntries(
						[...pageOf(engine, person).container.querySelectorAll("main dl > div")].map((figure) => [
							figure.querySelector("dt")?.textContent,
							figure.querySelector("dd")?.textContent,
						]),
					),
				),
			guestPrints: Effect.fnUntraced(function* () {
				story.tell("a guest prints an invoice");
				const guest = yield* engine.join("Guest", "user");
				yield* Effect.promise(() => engine.accounts.updateUser(guest.user.id, { isAnonymous: true }));
				yield* prints(engine, guest.cookies);
			}),
			joined: Effect.fnUntraced(function* (name: string, daysAgo: number) {
				story.tell(daysAgo === 0 ? `${name} joins` : `${name} joined ${daysAgo} days ago`);
				const { cookies, user } = yield* engine.join(name, "user");
				const createdAt = DateTime.toDateUtc(DateTime.subtract(yield* DateTime.now, { days: daysAgo }));
				yield* Effect.promise(() => engine.accounts.updateUser(user.id, { createdAt }));
				engine.newcomers.set(name, cookies);
			}),
			joinsAndPrints: Effect.fnUntraced(function* (name: string) {
				story.tell(`${name} joins and prints an invoice`);
				yield* prints(engine, (yield* engine.join(name, "user")).cookies);
			}),
			lastDay: (person: Member, chart: string) => lastDay(pageOf(engine, person), chart),
			newcomerPrints: Effect.fnUntraced(function* (name: string) {
				story.tell(`${name} prints an invoice`);
				yield* prints(engine, engine.newcomers.get(name) ?? []);
			}),
			opensInvoice: Effect.fnUntraced(function* (person: Member) {
				story.tell(`${person} opens the page that shows when an invoice is due`);
				const rpc = yield* (yield* engine.visit(person)).rpc(Invoices);
				yield* engine.countedOnce(
					Effect.exit(firstChange(rpc["invoices.$changes"]({ queries: [{ payload: { customer: "Miller" }, query: "due" }] }))),
				);
			}, Effect.scoped),
			opensPage: Effect.fnUntraced(function* (person: Member, path: string) {
				story.tell(`${person} opens ${path}`);
				engine.open.set(person, yield* openTeamPage(engine, person, path));
			}),
			panel: (person: Member, title: string) =>
				Effect.sync(() =>
					[...(regionOf(pageOf(engine, person).container, title)?.querySelectorAll("li") ?? [])].map(({ textContent }) => textContent),
				),
			phoneAsks: () => {
				story.tell("an installed app asks the host for a newer page");
				return engine.countedOnce(Effect.promise(() => fetch(`${engine.url}/phone`)));
			},
			prints: (person: Member) => {
				story.tell(`${person} prints an invoice`);
				return prints(engine, engine.team[person].cookies);
			},
			readsOverviewDirectly: Effect.fnUntraced(function* (person: Member) {
				story.tell(`${person} asks the server for the overview`);
				return yield* answered((yield* (yield* engine.visit(person)).rpc(Overview))["admin.overview.read"]());
			}, Effect.scoped),
			strangerPrints: Effect.fnUntraced(function* () {
				story.tell("a stranger tries to print an invoice");
				const rpc = yield* (yield* httpVisitor(engine.url)).rpc(Invoices);
				return yield* Effect.isFailure(rpc["invoices.print"]({ customer: "Miller" }));
			}, Effect.scoped),
		};
	},
});
