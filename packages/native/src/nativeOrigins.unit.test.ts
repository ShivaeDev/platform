import { expect, it } from "vitest";
import { nativeOrigins } from "#nativeOrigins.ts";
import { notes } from "#test/notes.ts";

it.each([
	["https://notes.example.com", "app.notes.example.com"],
	["https://www.example.com", "app.example.com"],
	["https://notes.example.com:8443", "app.notes.example.com"],
])("gives the pages of the app for %s the name %s on both systems", (origin, hostname) => {
	expect(nativeOrigins({ ...notes.app, origin })).toStrictEqual([`capacitor://${hostname}`, `https://${hostname}`]);
});
