import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { keepsDrafts, orders } from "#test/order/story.tsx";

orders.it(
	"a password input shows what she types while the form hides it, and the save receives it",
	[],
	function* ({ fields, passwordsReceived, saves, types, valuesInTheForm }) {
		yield* types("Password", "correct horse");
		yield* types("Password again", "correct horse");

		yield* saves();

		yield* outcomes([
			["fields", () => fields(), { Password: "correct horse" }],
			["values in the form", () => valuesInTheForm(), expect.not.stringContaining("horse")],
			["passwords received", () => passwordsReceived(), ["correct horse"]],
		]);
	},
);

orders.it(
	"a password that the schema refuses says so without repeating it, and is not sent",
	[],
	function* ({ messages, saves, storedOrders, types }) {
		yield* types("Password", "horse");
		yield* types("Password again", "horse");

		yield* saves();

		yield* outcomes([
			["messages", () => messages(), ["Password: This does not look right"]],
			["stored orders", () => storedOrders(), []],
		]);
	},
);

orders.it(
	"a password is never in a draft, also when its field is plain text, and starts blank after a reload",
	[keepsDrafts],
	function* ({ fields, passwordsReceived, reloads, saves, storedDraft, types }) {
		yield* types("Password", "correct horse");
		yield* types("Password again", "correct horse");
		yield* types("Current password", "old horse");
		expect(yield* storedDraft()).toBeUndefined();

		yield* types("Name", "Grace");
		yield* outcomes([
			["stored draft", () => storedDraft(), expect.stringContaining("Grace")],
			["stored draft without the password", () => storedDraft(), expect.not.stringMatching(/horse|redacted/u)],
		]);

		yield* reloads();
		yield* saves();

		yield* outcomes([
			["fields", () => fields(), { "Current password": "", Name: "Grace", Password: "", "Password again": "" }],
			["passwords received", () => passwordsReceived(), [""]],
		]);
	},
);
