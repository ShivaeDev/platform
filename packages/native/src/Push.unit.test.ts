import { describe, expect, it } from "vitest";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

function declaring(...ids: readonly string[]) {
	const push = { actions: { usual: ids.map((id) => ({ id, title: id })) }, channel: "Reminders" };
	return () => defineNativeApp({ ...notes.app, parts: { push } });
}

describe("the push part of a declaration", () => {
	it("refuses a fourth button, which Android would leave out", () => {
		expect(declaring("a", "b", "c", "d")).toThrow(/Expected one to 3 buttons[\s\S]*\["actions"\]\["usual"\]/u);
	});

	it("refuses two buttons with one id", () => {
		expect(declaring("log", "log")).toThrow(/no other button of the set has[\s\S]*\["actions"\]\["usual"\]\[1\]\["id"\]/u);
	});

	it("refuses a button that opens the app and takes a reply", () => {
		const push = { actions: { usual: [{ id: "note", opens: true, reply: "Write", title: "Write" }] }, channel: "Reminders" } as const;

		expect(() => defineNativeApp({ ...notes.app, parts: { push } })).toThrow(
			/either opens the app or takes a reply[\s\S]*\["usual"\]\[0\]\["reply"\]/u,
		);
	});

	it("refuses an entitlement that the part writes itself", () => {
		const app = { ...notes.app, ios: { entitlements: { "keychain-access-groups": "production" } } };

		expect(() => defineNativeApp({ ...app, parts: { push: notes.parts.push } })).toThrow(/keychain-access-groups comes from parts\.push/u);
		expect(defineNativeApp(app)).toStrictEqual(app);
	});
});
