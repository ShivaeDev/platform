import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Story } from "effect/ui/testing";
import { formCore } from "#effectui/form/formCore.ts";
import type { Values } from "#effectui/form/lower.ts";
import { Serving } from "#effectui/form/plate.ts";
import { Settings } from "#effectui/form/water.ts";

const Title = Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a title" }));
const editing = (payload: Schema.Top) => formCore("Form", payload as never, (input) => Effect.succeed(input));
const typed = (path: string, value: unknown, at: number | null = null) => ({ _tag: "Changed", at, path, value }) as const;

function explored(payload: Schema.Top, start: Values, messages: readonly ReturnType<typeof typed>[]) {
	const { Form, Message, Save } = editing(payload);
	const fits = Schema.is(Schema.toType(payload) as Schema.Codec<unknown>);
	const found = Story.explore(Form, start, {
		commands: [[Save, { success: ({ input }) => [Message.Saved({ value: input }), Message.Refused({ field: null, message: "offline" })] }]],
		depth: 30,
		invariant: (story) => story.pending.length <= 1 && (story.model.sent !== null) === (story.pending.length === 1),
		messages: [...messages, Message.Submitted()],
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
	const { Form, Message, Save } = editing(Settings);
	const row = { goalMaxMl: 2500, goalMl: 2000, quickAmountsMl: [250, 500, 750] };
	const story = Story.start(Form, row)
		.send(typed("quickAmountsMl", "", 1))
		.send(typed("quickAmountsMl", "900", 3))
		.send(Message.Submitted());
	story.expectExact(Save.make({ input: { ...row, quickAmountsMl: [250, 750, 900] } }));
	const refused = Story.start(Form, row).send(typed("goalMaxMl", "1900")).send(Message.Submitted()).expectNone();
	expect(Story.parts(Form, refused.current).wrong).toEqual([["goalMaxMl", "Must be at least the lower number"]]);
	const emptied = [0, 1, 2]
		.reduce((at, box) => at.send(typed("quickAmountsMl", "", box)), Story.start(Form, row))
		.send(Message.Submitted())
		.expectNone();
	expect(Story.parts(Form, emptied.current).wrong).toEqual([["quickAmountsMl", "Keep at least one amount"]]);
});

it("sends what nobody typed as it came, and an absent key stays absent", () => {
	const { Form, Message, Save } = editing(
		Schema.Struct({ brand: Schema.NullOr(Schema.String), note: Schema.optionalKey(Schema.String), rest: Schema.NullOr(Schema.Int), title: Title }),
	);
	const row = { brand: "", rest: null, title: "A" };
	Story.start(Form, row)
		.send(typed("title", "B"))
		.send(Message.Submitted())
		.expectExact(Save.make({ input: { ...row, title: "B" } }));
	Story.start(Form, { ...row, brand: "Acme", rest: 90 })
		.send(typed("brand", "  "))
		.send(typed("rest", " "))
		.send(Message.Submitted())
		.expectExact(Save.make({ input: { brand: null, rest: null, title: "A" } }));
});

it("lets go of typed text once the row says it too", () => {
	const { Form, Message, Save } = editing(Schema.Struct({ title: Title, version: Schema.Int }));
	const story = Story.start(Form, { title: "A", version: 1 }).send(typed("title", " B ")).send(Message.Submitted());
	story.resolve(Save, Message.Saved({ value: null })).emitted({ _tag: "Saved", value: null } as never);
	story.props({ title: "B", version: 2 });
	expect(Story.parts(Form, story.current).dirty).toBe(false);
	story.props({ title: "C", version: 3 });
	expect(Story.parts(Form, story.current).drafts["title"]).toBe("C");
});

it("keeps what was saved until the page hands in the saved row, and never holds back a newer one", () => {
	const { Form, Message, Save } = editing(Schema.Struct({ title: Title }));
	const shown = (story: { readonly current: never }) => Story.parts(Form, story.current).drafts["title"];
	const sent = () => Story.start(Form, { title: "A" }).send(typed("title", "B")).send(Message.Submitted());
	const quiet = sent();
	quiet.resolve(Save, Message.Saved({ value: null })).emitted({ _tag: "Saved", value: null } as never);
	expect([shown(quiet as never), Story.parts(Form, quiet.current).dirty]).toEqual(["B", false]);
	const jumped = sent();
	jumped.keepPending(Save).props({ title: "C" });
	jumped.resolve(Save, Message.Saved({ value: null })).emitted({ _tag: "Saved", value: null } as never);
	expect(shown(jumped as never)).toBe("C");
});
