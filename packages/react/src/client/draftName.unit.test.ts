import { Option, Redacted, Schema } from "effect";
import { expect, it } from "vitest";
import { createDraftName, editorDraftName } from "#client/draftName.ts";

const Fields = { text: Schema.String, title: Schema.String };
const first = { name: "notes.get", payload: { id: 1 }, subject: undefined };

it.each([
	["another operation", createDraftName("notes.add", Fields, { id: 1 })],
	["another record", createDraftName("notes.save", Fields, { id: 2 })],
	["the same digits as text", createDraftName("notes.save", Fields, { id: "1" })],
	["other fields", createDraftName("notes.save", { text: Schema.String }, { id: 1 })],
	["an editor of the record", editorDraftName("notes.save", Fields, first, { id: 1 })],
])("a create form shares no draft with %s", (_, other) => {
	expect(other).not.toBe(createDraftName("notes.save", Fields, { id: 1 }));
});

function backwards<TValue>(written: Readonly<Record<string, TValue>>) {
	return Object.fromEntries(Object.entries(written).reverse());
}

it("the order in which the application writes its values makes no other draft", () => {
	const fixed = { id: 1, list: 2 };
	expect(createDraftName("notes.save", backwards<Schema.String>(Fields), backwards(fixed))).toBe(createDraftName("notes.save", Fields, fixed));
});

it.each([
	["a value under a name that a log would mask", (token: string) => ({ token })],
	["such a value further inside", (token: string) => ({ invitations: [{ token }] })],
	["a redacted value", (code: string) => ({ code: Redacted.make(code) })],
])("%s tells two drafts apart and does not stand in their names", (_, fixed) => {
	const [one, two] = ["alice-invitation", "bob-invitation"].map((secret) => createDraftName("notes.join", Fields, fixed(secret)));
	expect(one).not.toBe(two);
	expect(`${one}${two}`).not.toContain("-invitation");
});

it.each([
	["a day", new Date("2026-01-01"), new Date("2026-01-02")],
	["a set", new Set([1]), new Set([2])],
	["an option", Option.some(1), Option.none()],
])("%s in fixed tells two drafts apart", (_, one, two) => {
	expect(createDraftName("notes.save", Fields, { about: one })).not.toBe(createDraftName("notes.save", Fields, { about: two }));
});

it.each([
	["another query", { ...first, name: "notes.find" }],
	["another record", { ...first, payload: { id: 2 } }],
	["another person's view of it", { ...first, subject: "bob" }],
])("an editor shares no draft with one of %s", (_, other) => {
	expect(editorDraftName("notes.save", Fields, other, undefined)).not.toBe(editorDraftName("notes.save", Fields, first, undefined));
});

it("an editor keeps its draft when a version in fixed moves on", () => {
	expect(editorDraftName("notes.save", Fields, first, { id: 1, version: 2 })).toBe(
		editorDraftName("notes.save", Fields, first, { id: 1, version: 1 }),
	);
});

it("an editor of the application's own query goes by fixed, and without it has no draft", () => {
	expect(editorDraftName("notes.save", Fields, undefined, { id: 1 })).not.toBe(editorDraftName("notes.save", Fields, undefined, { id: 2 }));
	expect(editorDraftName("notes.save", Fields, undefined, undefined)).toBeUndefined();
});
