import { Deferred, Effect, Fiber, Option, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { waitForBlockedSessions } from "@shivaedev/test-sql/server/waitForBlockedSessions.ts";
import { answered as answeredWith } from "@shivaedev/test-story/server/answers.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { stop } from "#test/app-host/state.ts";
import { UNLISTED_HOSTNAME } from "#test/notes-app/host.ts";
import { type Door, openPage, type Page } from "#test/notes-app/page.ts";
import { personOf } from "#test/notes-app/personOf.ts";
import { type Asked, ask, live, type Question } from "#test/notes-app/questions.ts";
import type { NotesApp } from "#test/notes-app/story.ts";
import { wordsShown } from "#test/notes-app/wordsShown.ts";

function named(question: Question, of: string | undefined) {
	return of === undefined ? `the ${question}` : `${of}'s ${question}`;
}

function asked(device: string, of: string = personOf(device)): Asked {
	return { of, ...(of === personOf(device) ? {} : { subject: of }) };
}

function isStoppedCall({ message }: { readonly message: unknown }) {
	return String(message).startsWith("RPC interrupted");
}

// What people do and see on the pages they have open. A device opens its page with the first thing it does there.
export function pageVerbs(app: NotesApp, tell: (line: string) => void) {
	const page = Effect.fnUntraced(function* (device: string, door: Door = device.endsWith("phone") ? "phone" : "socket") {
		const key = `${device} by ${door}`;
		const existing = app.pages.get(key);
		if (existing !== undefined) {
			return existing;
		}
		const host = app.onSecondHost.has(device) ? app.second : app.first;
		const url = app.unlisted.has(device) ? host.url.replace("127.0.0.1", UNLISTED_HOSTNAME) : host.url;
		const opened = yield* openPage(url, device === "a visitor" ? undefined : device, door);
		app.pages.set(key, opened);
		return opened;
	});
	function on<A, E, R>(device: string, use: (page: Page) => Effect.Effect<A, E, R>, door?: Door) {
		return Effect.flatMap(page(device, door), use);
	}
	function answered<A, E, R>(device: string, use: (page: Page) => Effect.Effect<A, E, R>, door?: Door) {
		return answeredWith(on(device, use, door), wordsShown);
	}
	function together<A, E, R>(devices: readonly string[], use: (device: string) => Effect.Effect<A, E, R>) {
		return Effect.forEach(devices, use, { concurrency: "unbounded" });
	}
	function shown(device: string, question: Question, of?: string) {
		return on(device, (opened) => Effect.map(opened.sync, () => opened.shown(named(question, of))));
	}
	function watches(device: string, question: Question, of?: string) {
		return on(device, (opened) => opened.watch(named(question, of), live(opened, question, asked(device, of))));
	}
	// The host learns that a browser is gone only from its connection, which can take a moment.
	const stopsCalls = Effect.fnUntraced(function* <E, R>(act: Effect.Effect<unknown, E, R>, calls: number) {
		const { logs } = app.first;
		const all = logs.logs.filter(isStoppedCall).length + calls;
		yield* act;
		yield* logs.untilLogged(() => logs.logs.filter(isStoppedCall).length >= all, { name: `the host stops ${calls} of the page's calls` });
	});
	return {
		closes: (device: string) => {
			tell(`${device} closes the page`);
			return on(device, ({ closes, liveViews }) => stopsCalls(closes, liveViews()));
		},
		comeBack: (devices: readonly string[]) => together(devices, (device) => on(device, ({ reopened }) => reopened)),
		downloads: (device: string) => {
			tell(`${device} downloads their notes`);
			return answered(device, ({ call }) =>
				Effect.map(
					call((client) => Stream.runCollect(client("notes.download", undefined))),
					(texts) => texts.join(", "),
				),
			);
		},
		ended: (device: string, question: Question, of?: string) =>
			on(device, (opened) => opened.untilEnded(named(question, of), live(opened, question, asked(device, of)))),
		follows: (device: string) => {
			tell(`${device} opens a page that follows the notes for as long as it is open`);
			return Effect.gen(function* () {
				const following = yield* Deferred.make<void>();
				const { call } = yield* page(device);
				yield* Effect.forkScoped(
					call((client) => Stream.runForEach(client("notes.follow", undefined), () => Deferred.succeed(following, undefined))),
				);
				yield* Deferred.await(following);
			});
		},
		givesUpWriting: Effect.fnUntraced(function* (device: string, text: string) {
			tell(`${device} writes the note "${text}" and gives up while the database is still busy with it`);
			const { pid, release } = yield* heldLock(SqlClient.SqlClient.use((sql) => sql`lock table notes in exclusive mode`));
			const list = `${personOf(device)}'s list`;
			const writing = yield* Effect.forkChild(on(device, ({ call }) => call((client) => client("notes.write", { list, text })), "post"));
			yield* waitForBlockedSessions(pid);
			yield* stopsCalls(Fiber.interrupt(writing), 1);
			yield* release;
		}, Effect.scoped),
		hostStopsWhileWriting: Effect.fnUntraced(function* (device: string, text: string) {
			tell(`${device} writes the note "${text}", and the host is told to stop while the database is still busy with it`);
			const { pid, release } = yield* heldLock(SqlClient.SqlClient.use((sql) => sql`lock table notes in exclusive mode`));
			const list = `${personOf(device)}'s list`;
			const writing = yield* Effect.forkChild(
				answered(device, ({ call }) =>
					Effect.as(
						call((client) => client("notes.write", { list, text })),
						"written",
					),
				),
			);
			yield* waitForBlockedSessions(pid);
			const stopping = yield* Effect.forkChild(stop(app.first));
			yield* untilTimer("20 seconds");
			yield* release;
			yield* Fiber.join(stopping);
			return yield* Fiber.join(writing);
		}, Effect.scoped),
		opens: (devices: readonly string[], questions: readonly Question[]) => {
			tell(`${devices.join(", ")} open ${questions.join(" and ")}`);
			return together(devices, (device) => Effect.forEach(questions, (question) => watches(device, question)));
		},
		reads: (device: string, question: Question, of?: string, door?: Door) => {
			tell(`${device} asks for ${named(question, of)}${door === undefined ? "" : ` by ${door}`}`);
			return answered(device, (opened) => ask(opened, question, asked(device, of)), door);
		},
		readsServedPage: (door: Door) => {
			tell(`a visitor asks which page the host serves by ${door}`);
			return answered(
				"a visitor",
				({ call }) =>
					Effect.map(
						call((client) => Stream.runHead(client("platform.hostVersion.watch", undefined))),
						Option.getOrElse(() => "no page"),
					),
				door,
			);
		},
		roleBecomes: (person: string, role: string) => {
			tell(`${person}'s role becomes ${role}`);
			return Effect.sync(() => app.members.roles.set(person, role));
		},
		savesTheme: (device: string, theme: string, door?: Door) => {
			tell(`${device} chooses the theme ${theme.slice(0, 20)}`);
			return answered(
				device,
				({ call }) =>
					Effect.as(
						call((client) => client("theme.save", { theme })),
						"saved",
					),
				door,
			);
		},
		shown,
		shownIn: (devices: readonly string[], questions: readonly Question[]) =>
			Effect.forEach(
				devices.flatMap((device) => questions.map((question) => [device, question] as const)),
				([device, question]) => shown(device, question),
			),
		signsIn: (person: string, device: string) => {
			tell(`${person} signs in on ${device}`);
			return Effect.sync(() => app.members.devices.set(device, person));
		},
		signsOut: (device: string) => {
			tell(`${device} signs out`);
			return Effect.sync(() => app.members.devices.delete(device));
		},
		socketsOpened: (device: string) => on(device, ({ sockets }) => Effect.sync(sockets)),
		unassigned: (coach: string, client: string) => {
			tell(`${coach} stops being ${client}'s coach`);
			return SqlClient.SqlClient.use((sql) => sql`delete from coaching_assignments where coach = ${coach} and client = ${client}`);
		},
		visitTogether: (devices: readonly string[], door: Door) => {
			tell(`${devices.join(" and ")} visit at the same moment by ${door}`);
			return together(devices, (device) => on(device, ({ call }) => call((client) => client("visits.read", { together: true })), door));
		},
		watches: (device: string, question: Question, of?: string) => {
			tell(`${device} opens ${named(question, of)}`);
			return watches(device, question, of);
		},
		writes: (device: string, text: string, list = `${personOf(device)}'s list`) => {
			tell(`${device} writes the note "${text}" on ${list.slice(0, 40)}`);
			return answered(device, ({ call }) =>
				Effect.as(
					call((client) => client("notes.write", { list, text })),
					"written",
				),
			);
		},
		writesJournal: (device: string, note: string, of?: string) => {
			tell(`${device} writes "${note}" in ${of ?? "their own"} journal`);
			return answered(device, ({ api, run }) => run(api.coaching.write.run({ note }, of === undefined ? {} : { subject: of })));
		},
	};
}
