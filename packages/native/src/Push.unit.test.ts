import { describe, expect, it } from "vitest";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

describe("the push part of a declaration", () => {
	it("refuses an entitlement that the part writes itself", () => {
		const app = { ...notes.app, ios: { entitlements: { "keychain-access-groups": "production" } } };

		expect(() => defineNativeApp({ ...app, parts: { push: notes.parts.push } })).toThrow(/keychain-access-groups comes from parts\.push/u);
		expect(defineNativeApp(app)).toStrictEqual(app);
	});
});
