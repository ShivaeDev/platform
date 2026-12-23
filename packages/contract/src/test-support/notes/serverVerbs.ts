import { Cause, Effect, Queue } from "effect";
import { SqlClient } from "effect/sql";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { LIVE_SYNC } from "#liveSyncRpc.ts";
import type { signedIn } from "#readPolicy.ts";
import { board } from "#test/notes/Board.ts";
import { startWithoutPolicies } from "#test/notes/host.ts";
import { sentence } from "#test/notes/page.ts";
import type { ListsFault } from "#test/notes/Readings.ts";
import type { NotesApp, Person } from "#test/notes/story.ts";
import { timePasses } from "#test/notes/timePasses.ts";
import type { TroubleState } from "#test/trips/Trouble.ts";

export function serverVerbs(app: NotesApp, tell: (line: string) => void) {
	return {
		breaksOnNextCatchUp: () => {
			tell("the server breaks on the next catch-up that a page asks for");
			return Effect.sync(() => {
				app.readings.nextCatchUp.breaks = true;
			});
		},
		catchUpsAsked: () => Effect.map(app.spans.names(), (names) => names.filter((name) => name === LIVE_SYNC).length),
		// Somebody with a database console tells the app nothing.
		changesByHand: (id: number, text: string) => {
			tell(`somebody changes note ${id} to "${text}" by hand in the database`);
			return SqlClient.SqlClient.use((sql) => sql`update notes set text = ${text} where id = ${id}`);
		},
		// The host is already up, so its check at the start has passed.
		changesPolicyOfBoard: (policy: typeof signedIn | undefined) => {
			tell(`the running app ${policy === undefined ? "loses" : "changes"} the read policy of the notice board`);
			return Effect.acquireRelease(
				Effect.sync(() => {
					const declared = board.readPolicy;
					Reflect.set(board, "readPolicy", policy);
					return declared;
				}),
				(declared) => Effect.sync(() => Reflect.set(board, "readPolicy", declared)),
			);
		},
		hasReported: (word: string) =>
			Effect.sync(() =>
				[...app.reports, ...app.logs.logs.map(({ cause, message }) => `${JSON.stringify(message)} ${Cause.pretty(cause)}`)].some((line) =>
					line.includes(word),
				),
			),
		hearsDatabaseNewsAgain: () => {
			tell("the server is told about saved changes again");
			return timePasses(
				app.pages,
				app.logs.untilLogged(({ message }) => String(message).includes("listener recovered"), { name: "the recovered listener" }),
			);
		},
		holds: (what: "catchUps" | "replies") => {
			tell(`the server holds its ${what === "replies" ? "answer to each saved change" : "word that a catch-up is over"}`);
			return app.readings[what].close;
		},
		holdsAnswers: () => {
			tell("the server holds what it has read before it answers");
			return app.readings.answers.close;
		},
		holdsSaves: () => {
			tell("the server holds each change before it saves it");
			return app.readings.saves.close;
		},
		keepsNotes: () =>
			Effect.map(
				SqlClient.SqlClient.use((sql) => sql`select text from notes order by id`),
				(rows) => rows.map(({ text }) => text),
			),
		letsAnswersGo: () => {
			tell("the server lets its answers go");
			return app.readings.answers.open;
		},
		letsGo: (what: "catchUps" | "replies") => {
			tell("the server lets go what it held");
			return app.readings[what].open;
		},
		letsRead: (reader: Person, owner: Person) => {
			tell(`the team's roster lets ${reader} read ${owner}'s notes again`);
			return Effect.sync(() => app.directory.guests.set(owner, new Set([reader])));
		},
		letsSavesGo: () => {
			tell("the server saves what it held");
			return app.readings.saves.open;
		},
		listsFail: (fault: ListsFault) => {
			tell(`from now on the lists ${fault}`);
			return Effect.sync(() => {
				app.readings.lists.fault = fault;
			});
		},
		losesDatabaseNews: () => {
			tell("the server loses the connection that tells it about saved changes");
			return SqlClient.SqlClient.use(
				(sql) => sql`select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and query ilike 'listen%'`,
			).pipe(Effect.andThen(app.logs.untilLogged(({ message }) => String(message).includes("listener lost"), { name: "the lost listener" })));
		},
		operationSpans: () => Effect.map(app.spans.names(), (names) => names.filter((name) => /^(?:Notes|Trips|Cabin)\.[a-z]+$/u.test(name))),
		readsListsAgain: () => {
			tell("the server reads the lists again");
			return Effect.sync(() => {
				app.readings.lists.fault = undefined;
			});
		},
		rosterAsked: () => Effect.sync(() => [...app.directory.asked]),
		rosterGoesDown: () => {
			tell("the team's roster goes down");
			return Effect.sync(() => {
				app.directory.up = false;
			});
		},
		rosterIsBack: () => {
			tell("the team's roster is back");
			return Effect.sync(() => {
				app.directory.up = true;
			});
		},
		startsWithoutPolicies: () => {
			tell("an app whose queries forgot their read policies starts");
			return answered(Effect.as(startWithoutPolicies, "started"), sentence);
		},
		takesAccessFrom: (reader: Person, owner: Person) => {
			tell(`the team's roster no longer lets ${reader} read ${owner}'s notes`);
			return Effect.sync(() => app.directory.guests.get(owner)?.delete(reader));
		},
		tripsHave: (kind: TroubleState["kind"]) => {
			tell(`from now on the trips have ${kind === "none" ? "no trouble" : kind}`);
			return Effect.sync(() => {
				app.trouble.kind = kind;
			});
		},
		untilAnswerWaits: () => Queue.take(app.readings.waiting),
		warned: () => Effect.sync(() => app.logs.logs.filter(({ level }) => level === "Warn").map(({ message }) => String(message))),
		wasRead: () => Effect.sync(() => [...app.readings.read]),
	};
}
