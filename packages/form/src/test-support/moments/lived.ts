import { Cause, Effect, Schema } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";
import { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { propsOf } from "#test/moments/explored.ts";
import { FormEvents, FormMessage } from "#ui/core/FormMessage.ts";
import { formCore } from "#ui/core/form.ts";
import { moveFocus } from "#ui/core/moveFocus.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

const MOVES = [
	"types",
	"types more",
	"saves",
	"answered",
	"answer lost",
	"refused",
	"other device",
	"row arrives",
	"keeps mine",
	"takes theirs",
] as const;
type Move = (typeof MOVES)[number];

const Row = Schema.Struct({ id: Schema.Int, title: Schema.Trim.check(Schema.isNonEmpty()), version: Schema.Int });
const { Form } = formCore({ name: "Form", payload: Row, run: Effect.succeed });

export function ordersOf(length: number): readonly (readonly Move[])[] {
	if (length === 0) {
		return [[]];
	}
	const possibleBeginnings = ordersOf(length - 1).filter((moves) => lived(moves) !== undefined);
	return possibleBeginnings.flatMap((before) => MOVES.map((move) => [...before, move]));
}

type Answer = (sent: typeof Row.Type) => void;

// One person at one form, while the answers, a second device and the records of the page come in the order of `moves`. Undefined when that
// order cannot happen, because an answer has no save to go with or nobody asks whose text stays.
export function lived(moves: readonly Move[]) {
	let server: typeof Row.Type = { id: 1, title: "A", version: 1 };
	let unsaved: string | undefined;
	// What the form shows while she leaves it alone, and what of it she began to type over or has decided against since.
	let untouched = server.title;
	let known = server.title;
	const own = new Set<string>();
	const lost: string[] = [];
	const overwritten: string[] = [];
	const story = Story.start(Form, propsOf(server));
	function shown() {
		return Story.parts(Form, story.current);
	}
	function sentNow() {
		const running = story.current.pending.find(({ command }) => command.name === "SendCommand");
		return running === undefined ? undefined : Schema.decodeUnknownSync(Row)(valuesIn(valuesIn(running.command.args)?.input)?.input);
	}
	function presses(message: FormMessage) {
		story.send(message);
		if (story.current.pending.some(({ command }) => command.name === "Form.moveFocus")) {
			story.resolve(moveFocus, Component.noop);
		}
	}
	function types(value: string) {
		known = unsaved === undefined ? untouched : known;
		unsaved = value === untouched && sentNow() === undefined ? undefined : value;
		story.send(FormMessage.Changed({ also: {}, at: null, done: false, path: "title", value }));
	}
	function isServed(sent: typeof Row.Type) {
		server = { ...sent, version: server.version + 1 };
		return server;
	}
	const answers: Partial<Record<Move, Answer>> = {
		"answer lost": (sent) => {
			own.add(sent.title);
			isServed(sent);
			story.fail(SendCommand, Cause.fail("offline"));
		},
		answered: (sent) => {
			const value = isServed(sent);
			unsaved = unsaved?.trim() === sent.title ? undefined : unsaved;
			untouched = sent.title;
			known = sent.title;
			story.resolve(SendCommand, value).emitted(FormEvents.Saved({ value }));
		},
		refused: () => {
			story.fail(SendCommand, Cause.fail("offline"));
		},
	};
	const choices: Partial<Record<Move, () => void>> = {
		"keeps mine": () => {
			known = untouched;
			presses(FormMessage.Filled({ before: null, fills: [{ field: "title", whose: "mine" }] }));
		},
		"takes theirs": () => {
			unsaved = undefined;
			presses(FormMessage.Filled({ before: null, fills: [{ field: "title", whose: "theirs" }] }));
		},
	};
	const others: Partial<Record<Move, () => void>> = {
		"other device": () => {
			server = { ...server, title: "Theirs", version: server.version + 1 };
		},
		"row arrives": () => {
			story.props(propsOf(server));
			unsaved = unsaved === server.title ? undefined : unsaved;
			untouched = server.title;
		},
		saves: () => {
			const waited = sentNow() !== undefined;
			presses(FormMessage.Submitted());
			if (!waited && sentNow() !== undefined && unsaved !== undefined && known !== untouched && !own.has(untouched)) {
				overwritten.push(untouched);
			}
		},
		types: () => types("Buy "),
		"types more": () => types("Buy milk"),
	};
	function keepsSaving() {
		if (sentNow() !== undefined) {
			story.keepPending(SendCommand);
		}
	}
	function happens(move: Move): boolean {
		const answer = answers[move];
		const sent = sentNow();
		if (answer !== undefined) {
			if (sent !== undefined) {
				answer(sent);
			}
			return sent !== undefined;
		}
		const choice = choices[move];
		if (choice !== undefined && shown().overtaken.length === 0) {
			return false;
		}
		keepsSaving();
		(choice ?? others[move])?.();
		return true;
	}
	for (const move of moves) {
		if (!happens(move)) {
			return;
		}
		if (unsaved !== undefined && shown().draftAt("title") !== unsaved) {
			lost.push(unsaved);
		}
	}
	keepsSaving();
	story.props(propsOf(server));
	const { dirty, draftAt, saving } = shown();
	const title = unsaved ?? server.title;
	const ends = { dirty, lost, overwritten, saving, title: draftAt("title") };
	return { ends, expected: { dirty: title.trim() !== server.title, lost: [], overwritten: [], saving: sentNow() !== undefined, title } };
}
