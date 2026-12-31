import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";
import { ToastProvider } from "effect/ui/kit";
import { refused, settled } from "#effectui/platform.ts";
import { formCore } from "#effectui/form/formCore.ts";
import { MoveFocus } from "#effectui/form/moveFocus.ts";
import type { Values } from "#effectui/form/lower.ts";
import { Serving } from "#effectui/form/plate.ts";
import { Settings } from "#effectui/form/water.ts";

const Title = Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a title" }));
const editing = (payload: Schema.Top, focuses = true) =>
	formCore({ name: "Form", payload: payload as never, run: (input) => Effect.succeed(input) }, new Set(), focuses);
const sentBy = (story: { readonly current: { readonly pending: readonly { readonly command: { readonly args: unknown } }[] } }) =>
	(story.current.pending[0]?.command.args as { readonly input: Values }).input;
const typed = (path: string, value: unknown, at: number | null = null) => ({ _tag: "Changed", also: {}, at, path, save: false, value }) as const;
const left = (path: string) => ({ _tag: "Left", id: path, path }) as const;

type Sent = ReturnType<typeof typed> | ReturnType<typeof left>;

function explored(payload: Schema.Top, start: Values, messages: readonly Sent[]) {
	const { Form, Message, Save } = editing(payload, false);
	const fits = Schema.is(Schema.toType(payload) as Schema.Codec<unknown>);
	const found = Story.explore(Form, start, {
		commands: [[Save, { success: ({ input }) => [Message.Saved({ value: input }), Message.Refused({ field: null, message: "offline" })] }]],
		depth: 30,
		invariant: (story) => story.pending.length <= 1 && (story.model.sent !== null) === (story.pending.length === 1),
		messages: [...messages, Message.Submitted({ alone: false })],
		transition: ({ after, before, message }) => {
			if (message._tag === "Submitted") {
				return after.sent !== null || Story.parts(Form, { model: after, props: start }).wrong.length > 0;
			}
			if (message._tag === "Saved") {
				return (
					fits(message.value)
					&& Object.keys(before.typed).every((path) => before.typed[path] === before.sent?.typed[path] || after.typed[path] === before.typed[path])
				);
			}
			return true;
		},
	});
	expect(found.closed).toBe(true);
}

it("loses no typed text, sends one valid save at a time and never refuses in silence, in every order", () => {
	explored(Schema.Struct({ amount: Schema.NullOr(Schema.Int), title: Title }), {}, [
		typed("title", ""),
		typed("title", "milk"),
		typed("title", "bread"),
		typed("amount", "x"),
		left("amount"),
	]);
});

it("sends only the chosen case, whatever the hidden ones hold, in every order", () => {
	explored(Schema.Struct({ id: Schema.String, serving: Serving }), { id: "1", serving: { kind: "share", share: 0.5 } }, [
		typed("serving.kind", "grams"),
		typed("serving.kind", "share"),
		typed("serving.grams", "many"),
		typed("serving.grams", "300"),
	]);
});

it("skips empty boxes of a list and says a check over two fields at the one it names", () => {
	const { Form, Message } = editing(Settings);
	const row = { goalMaxMl: 2500, goalMl: 2000, quickAmountsMl: [250, 500, 750] };
	const story = Story.start(Form, row)
		.send(typed("quickAmountsMl", "", 1))
		.send(typed("quickAmountsMl", "900", 3))
		.send(Message.Submitted({ alone: false }));
	expect(sentBy(story)).toEqual({ ...row, quickAmountsMl: [250, 750, 900] });
	const refused = Story.start(Form, row)
		.send(typed("goalMaxMl", "1900"))
		.send(Message.Submitted({ alone: false }))
		.resolve(MoveFocus, Component.noop)
		.expectNone();
	expect(Story.parts(Form, refused.current).wrong).toEqual([["goalMaxMl", "Must be at least the lower number"]]);
	const emptied = [0, 1, 2]
		.reduce((at, box) => at.send(typed("quickAmountsMl", "", box)), Story.start(Form, row))
		.send(Message.Submitted({ alone: false }))
		.resolve(MoveFocus, Component.noop)
		.expectNone();
	expect(Story.parts(Form, emptied.current).wrong).toEqual([["quickAmountsMl", "Keep at least one amount"]]);
});

it("sends what nobody typed as it came, and an absent key stays absent", () => {
	const { Form, Message } = editing(
		Schema.Struct({ brand: Schema.NullOr(Schema.String), note: Schema.optionalKey(Schema.String), rest: Schema.NullOr(Schema.Int), title: Title }),
	);
	const row = { brand: "", rest: null, title: "A" };
	expect(
		sentBy(
			Story.start(Form, row)
				.send(typed("title", "B"))
				.send(Message.Submitted({ alone: false })),
		),
	).toEqual({ ...row, title: "B" });
	expect(
		sentBy(
			Story.start(Form, { ...row, brand: "Acme", rest: 90 })
				.send(typed("brand", "  "))
				.send(typed("rest", " "))
				.send(Message.Submitted({ alone: false })),
		),
	).toEqual({ brand: null, rest: null, title: "A" });
});

it("lets go of typed text once the row says it too", () => {
	const { Form, Message, Save } = editing(Schema.Struct({ title: Title, version: Schema.Int }));
	const story = Story.start(Form, { title: "A", version: 1 })
		.send(typed("title", " B "))
		.send(Message.Submitted({ alone: false }));
	story.resolve(Save, Message.Saved({ value: null })).emitted({ _tag: "Saved", value: null } as never);
	story.props({ title: "B", version: 2 });
	expect(Story.parts(Form, story.current).dirty).toBe(false);
	story.props({ title: "C", version: 3 });
	expect(Story.parts(Form, story.current).drafts["title"]).toBe("C");
});

it("keeps what was saved until the page hands in the saved row, and never holds back a newer one", () => {
	const { Form, Message, Save } = editing(Schema.Struct({ title: Title }));
	const shown = (story: { readonly current: never }) => Story.parts(Form, story.current).drafts["title"];
	const sent = () =>
		Story.start(Form, { title: "A" })
			.send(typed("title", "B"))
			.send(Message.Submitted({ alone: false }));
	const quiet = sent();
	quiet.resolve(Save, Message.Saved({ value: null })).emitted({ _tag: "Saved", value: null } as never);
	expect([shown(quiet as never), Story.parts(Form, quiet.current).dirty]).toEqual(["B", false]);
	const jumped = sent();
	jumped.keepPending(Save).props({ title: "C" });
	jumped.resolve(Save, Message.Saved({ value: null })).emitted({ _tag: "Saved", value: null } as never);
	expect(shown(jumped as never)).toBe("C");
});

const MOVES = ["types", "types more", "saves", "answered", "answer lost", "refused", "other device", "row arrives"] as const;
type Move = (typeof MOVES)[number];

// One person at one form while the answers, a second device and the page's rows come in any order.
function lived(moves: readonly Move[]) {
	const { Form, Message, Save } = editing(Schema.Struct({ id: Schema.Int, title: Title, version: Schema.Int }));
	let server = { id: 1, title: "A", version: 1 };
	let unsaved: string | undefined;
	let noticed = false;
	const story = Story.start(Form, server);
	const box = () => Story.parts(Form, story.current).drafts["title"];
	for (const move of moves) {
		const [running] = story.current.pending;
		const answers = move === "answered" || move === "answer lost" || move === "refused";
		if (running !== undefined && !answers) {
			story.keepPending(Save);
		}
		const sent = running === undefined ? undefined : (running.command.args as { readonly input: typeof server }).input;
		const saved = sent && { ...sent, version: server.version + 1 };
		if (move === "types" || move === "types more") {
			unsaved = move === "types" ? "Buy " : "Buy milk";
			story.send(typed("title", unsaved));
		} else if (move === "saves") {
			story.send(Message.Submitted({ alone: false }));
			if (noticed && running === undefined) {
				story.sent(ToastProvider, settled("offline"));
				noticed = false;
			}
		} else if (move === "other device") {
			server = { ...server, title: "Theirs", version: server.version + 1 };
		} else if (move === "row arrives") {
			story.props(server);
			unsaved = unsaved === server.title ? undefined : unsaved;
		} else if (sent !== undefined && saved !== undefined) {
			if (move !== "refused") {
				server = saved;
			}
			if (move === "answered") {
				unsaved = unsaved?.trim() === sent.title ? undefined : unsaved;
				story.resolve(Save, Message.Saved({ value: saved })).emitted({ _tag: "Saved", value: saved } as never);
			} else {
				story.resolve(Save, Message.Refused({ field: null, message: "offline" })).sent(ToastProvider, refused("offline"));
				noticed = true;
			}
		} else {
			return;
		}
		if (unsaved !== undefined && box() !== unsaved) {
			throw new Error(`${moves.join(", ")}: the box says "${String(box())}" and not "${unsaved}"`);
		}
	}
	if (story.current.pending.length > 0) {
		story.keepPending(Save);
	}
	story.props(server);
	const { dirty, saving } = Story.parts(Form, story.current);
	const expected = unsaved === undefined || unsaved === server.title ? server.title : unsaved;
	if (box() !== expected || dirty !== (expected.trim() !== server.title) || saving !== story.current.pending.length > 0) {
		throw new Error(`${moves.join(", ")}: ends with "${String(box())}" over "${server.title}", dirty ${dirty}, saving ${saving}`);
	}
}

it("keeps the text, shows the newest row and never sticks, in every order of five bad moments", () => {
	const orders = (left: number): readonly (readonly Move[])[] =>
		left === 0 ? [[]] : orders(left - 1).flatMap((before) => [before, ...(before.length === left - 1 ? MOVES.map((move) => [...before, move]) : [])]);
	for (const moves of orders(5)) {
		lived(moves);
	}
});
