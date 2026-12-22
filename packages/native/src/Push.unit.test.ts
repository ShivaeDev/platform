import { describe, expect, it } from "vitest";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

const LOG = { id: "log", title: "Log it" };

function declaring(push: object) {
	return () => Reflect.apply(defineNativeApp, undefined, [{ ...notes.app, parts: { push } }]);
}

describe("the push part of a declaration", () => {
	it.each([
		["no channel", {}, /\["parts"\]\["push"\]\["channel"\]/u],
		["a channel of two lines", { channel: "Reminders\nfor you" }, /Expected the name of the notification channel[\s\S]*\["channel"\]/u],
		["a set without buttons", { actions: { usual: [] }, channel: "Reminders" }, /Expected one to 3 buttons[\s\S]*\["actions"\]\["usual"\]/u],
		[
			"a fourth button, which Android would leave out",
			{ actions: { usual: ["a", "b", "c", "d"].map((id) => ({ id, title: id })) }, channel: "Reminders" },
			/Expected one to 3 buttons[\s\S]*\["actions"\]\["usual"\]/u,
		],
		[
			"two buttons with one id",
			{ actions: { usual: [LOG, LOG] }, channel: "Reminders" },
			/no other button of the set has[\s\S]*\["actions"\]\["usual"\]\[1\]\["id"\]/u,
		],
		[
			"a button without a text",
			{ actions: { usual: [{ id: "log", title: "" }] }, channel: "Reminders" },
			/Expected the text on a button[\s\S]*\["usual"\]\[0\]\["title"\]/u,
		],
		[
			"a set with a space in its name",
			{ actions: { "my set": [LOG] }, channel: "Reminders" },
			/Expected the name of a set of buttons[\s\S]*\["my set"\]/u,
		],
	])("refuses %s and names the field", (_, push, message) => {
		expect(declaring(push)).toThrow(message);
	});

	it.each(["aps-environment", "keychain-access-groups"])("refuses the entitlement %s, which the part writes itself", (name) => {
		const app = { ...notes.app, ios: { entitlements: { [name]: "production" } } };

		expect(() => defineNativeApp({ ...app, parts: { push: notes.parts.push } })).toThrow(new RegExp(`${name} comes from parts\\.push`, "u"));
		expect(defineNativeApp(app)).toStrictEqual(app);
	});
});
