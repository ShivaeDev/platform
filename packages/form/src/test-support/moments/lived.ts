import { Cause, Effect, Schema } from "effect";
import { Story } from "effect/ui/testing";
import { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { propsOf } from "#test/moments/explored.ts";
import { FormEvents, FormMessage } from "#ui/core/FormMessage.ts";
import { formCore } from "#ui/core/form.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

const MOVES = ["types", "types more", "saves", "answered", "answer lost", "refused", "other device", "row arrives"] as const;
type Move = (typeof MOVES)[number];

const Row = Schema.Struct({ id: Schema.Int, title: Schema.Trim.check(Schema.isNonEmpty()), version: Schema.Int });
const { Form } = formCore({ name: "Form", payload: Row, run: Effect.succeed });

export function ordersOf(length: number): readonly (readonly Move[])[] {
	return length === 0 ? [[]] : ordersOf(length - 1).flatMap((before) => MOVES.map((move) => [...before, move]));
}

// One person at one form, while the answers, a second device and the records of the page come in the order of `moves`. Undefined when that
// order cannot happen, because an answer has no save to go with.
export function lived(moves: readonly Move[]) {
	let server: typeof Row.Type = { id: 1, title: "A", version: 1 };
	let unsaved: string | undefined;
	// The title that the form shows while she leaves it alone. Typing just that is no change.
	let untouched = server.title;
	const story = Story.start(Form, propsOf(server));
	function shown() {
		return Story.parts(Form, story.current);
	}
	function sentNow() {
		const [running] = story.current.pending;
		return running === undefined ? undefined : Schema.decodeUnknownSync(Row)(valuesIn(valuesIn(running.command.args)?.input)?.input);
	}
	function answers(move: "answered" | "answer lost" | "refused", sent: typeof Row.Type) {
		const saved = { ...sent, version: server.version + 1 };
		server = move === "refused" ? server : saved;
		if (move !== "answered") {
			story.fail(SendCommand, Cause.fail("offline"));
			return;
		}
		unsaved = unsaved?.trim() === sent.title ? undefined : unsaved;
		untouched = sent.title;
		story.resolve(SendCommand, saved).emitted(FormEvents.Saved({ value: saved }));
	}
	function types(value: string) {
		unsaved = value === untouched && sentNow() === undefined ? undefined : value;
		story.send(FormMessage.Changed({ also: {}, at: null, done: false, path: "title", value }));
	}
	function happens(move: Exclude<Move, "answered" | "answer lost" | "refused">) {
		if (move === "saves") {
			story.send(FormMessage.Submitted());
		} else if (move === "other device") {
			server = { ...server, title: "Theirs", version: server.version + 1 };
		} else if (move === "row arrives") {
			story.props(propsOf(server));
			unsaved = unsaved === server.title ? undefined : unsaved;
			untouched = server.title;
		} else {
			types(move === "types" ? "Buy " : "Buy milk");
		}
	}
	const lost: string[] = [];
	for (const move of moves) {
		const sent = sentNow();
		if (move === "answered" || move === "answer lost" || move === "refused") {
			if (sent === undefined) {
				return undefined;
			}
			answers(move, sent);
		} else {
			if (sent !== undefined) {
				story.keepPending(SendCommand);
			}
			happens(move);
		}
		if (unsaved !== undefined && shown().draftAt("title") !== unsaved) {
			lost.push(unsaved);
		}
	}
	if (sentNow() !== undefined) {
		story.keepPending(SendCommand);
	}
	story.props(propsOf(server));
	const { dirty, draftAt, saving } = shown();
	const title = unsaved ?? server.title;
	const ends = { dirty, lost, saving, title: draftAt("title") };
	return { ends, expected: { dirty: title.trim() !== server.title, lost: [], saving: sentNow() !== undefined, title } };
}
