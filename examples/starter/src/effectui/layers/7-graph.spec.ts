import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Story } from "effect/ui/testing";
import { saveForm } from "#effectui/saveForm.ts";
import { shown } from "./shown.ts";
const Title = Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a title" }));
const { Form, Message, Save } = saveForm("Form", { run: (input: { readonly title: string }) => Effect.succeed(input) }, { fields: { title: Title }, input: ({ title }) => ({ title }), startsOver: true });
it("graph", () => {
	const nodes = new Map<string, number>();
	const list: unknown[] = [];
	const edges = new Map<string, unknown>();
	const id = (model: unknown) => { const k = JSON.stringify(model); if (!nodes.has(k)) { nodes.set(k, nodes.size); list.push(model); } return nodes.get(k); };
	const typed = (value: string) => Message.Changed({ field: "title", value });
	const found = Story.explore(Form, { fixed: null, values: { title: "" } }, {
		commands: [[Save, { success: ({ values }: { readonly values: { readonly title?: string } }) => [Message.Saved({ value: { title: values.title ?? "" } }), Message.Refused({ message: "offline" })] }]],
		depth: 20,
		messages: [typed(""), typed("milk"), typed("bread"), Message.Submitted()],
		transition: ({ after, before, message }) => { const e = { a: id(before), b: id(after), m: message._tag + (message._tag === "Changed" ? ` ${JSON.stringify(message.value)}` : "") }; edges.set(JSON.stringify(e), e); },
	});
	shown("graph", { found, nodes: list, edges: [...edges.values()] });
	expect(found.closed).toBe(true);
});
