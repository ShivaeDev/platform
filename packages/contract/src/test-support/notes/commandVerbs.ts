import { Effect, Fiber, Latch, type Scope } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { type ClientActivityState, isClientSettled } from "#clientActivity.ts";
import { CommandSignal, type CommandState, untilReflected } from "#commandSignal.ts";
import { type Page, sentence } from "#test/notes/page.ts";

type Notes = Page["notes"];
type Command = ReturnType<Notes["move"]["run"]> | ReturnType<Notes["write"]["run"]>;
interface Place {
	readonly day?: number;
	readonly list?: string;
}

function waitsFor(state: ClientActivityState) {
	if (state.connectionStatus === "waiting-for-connection") {
		return "a connection";
	}
	if (state.unreflectedCommands > 0) {
		return `${state.unreflectedCommands} not yet on the screen`;
	}
	if (state.catchUps > 0) {
		return "the end of a catch-up";
	}
	return isClientSettled(state) ? "nothing" : "an answer";
}

// A command is done once the page that sent it shows its change, so each verb here waits for that.
export function commandVerbs(person: string, page: Effect.Effect<Page, unknown, Scope.Scope>, tell: (line: string) => void) {
	let states: CommandState[] = [];
	const saved = Latch.makeUnsafe();
	let sent: Fiber.Fiber<string, unknown> | undefined;
	const send = Effect.fnUntraced(function* (words: string, command: (notes: Notes) => Command) {
		tell(`${person} ${words}`);
		const { notes, run } = yield* page;
		const reported: CommandState[] = [];
		states = reported;
		const followed = Effect.provideService(untilReflected<unknown, unknown, Effect.Services<Command>>(command(notes)), CommandSignal, (state) => {
			reported.push(state);
			if (state === "accepted") {
				saved.openUnsafe();
			}
		});
		return yield* answered(Effect.as(run(followed), "done"), sentence);
	});
	function write(texts: readonly string[], place: Place = {}) {
		const where = place.list === undefined ? "" : ` on the list ${place.list}`;
		return send(`writes "${texts.join('", then "')}"${where}`, (notes) => notes.write.run({ ...place, texts }));
	}
	return {
		clears: (day: number) => send(`deletes every note for day ${day}`, (notes) => notes.clear.run({ day })),
		commandFinishes: () => Effect.suspend(() => (sent === undefined ? Effect.die(`${person} has sent no command`) : Fiber.join(sent))),
		commandRuns: () => Effect.flatMap(page, ({ commandRuns }) => commandRuns),
		commandStates: () => Effect.sync(() => [...states]),
		discards: (list: string) => send(`deletes the notes of the list ${list} by SQL, naming that list`, (notes) => notes.discard.run({ list })),
		edits: (id: number, text: string) => send(`changes note ${id} to "${text}"`, (notes) => notes.edit.run({ id, text })),
		givesUp: () => {
			tell(`${person} gives up waiting`);
			return Effect.suspend(() => (sent === undefined ? Effect.die(`${person} has sent no command`) : Fiber.interrupt(sent)));
		},
		joins: (list: string) => send(`joins the list ${list}`, (notes) => notes.join.run({ list })),
		leaves: (list: string) => send(`leaves the list ${list}`, (notes) => notes.leave.run({ list })),
		moves: (id: number, list: string) => send(`moves note ${id} to the list ${list}`, (notes) => notes.move.run({ id, list })),
		startsMoving: Effect.fnUntraced(function* (id: number, list: string) {
			saved.closeUnsafe();
			sent = yield* Effect.forkScoped(send(`moves note ${id} to the list ${list}`, (notes) => notes.move.run({ id, list })));
		}),
		startsWriting: Effect.fnUntraced(function* (...texts: readonly string[]) {
			saved.closeUnsafe();
			sent = yield* Effect.forkScoped(write(texts));
		}),
		tidies: () => send("tidies up, which changes nothing", (notes) => notes.tidy.run()),
		untilSaved: () => saved.await,
		untilWaitsForConnection: () =>
			Effect.flatMap(page, ({ activity }) =>
				until(activity, ({ connectionStatus }) => connectionStatus === "waiting-for-connection", { name: "a command that waits for a connection" }),
			),
		waitingFor: () => Effect.flatMap(page, ({ activity }) => Effect.map(activity.current, waitsFor)),
		writes: (text: string, place?: Place) => write([text], place),
		writesSeveral: (...texts: readonly string[]) => write(texts),
	};
}
