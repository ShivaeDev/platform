import { describe, expect, it } from "vitest";
import { linkPath } from "#client/linkPath.ts";
import type { NativeApp } from "#NativeApp.ts";
import { pushLink } from "#pushLink.ts";
import { notes } from "#test/notes.ts";

const linked: NativeApp = { ...notes.app, appScheme: true, association: { ...notes.association, links: ["/join/*", "/reset-password"] } };

describe("a link to the site", () => {
	it("opens a declared path with its search and hash", () => {
		expect(linkPath(linked, "https://notes.example.com/join/k7?from=alice#names")).toBe("/join/k7?from=alice#names");
		expect(linkPath(linked, "https://notes.example.com/reset-password?token=t")).toBe("/reset-password?token=t");
	});
	it.each([
		["an undeclared path", "https://notes.example.com/settings"],
		["a path below an exact one", "https://notes.example.com/reset-password/more"],
		["a path that only starts like a declared one", "https://notes.example.com/joining"],
		["a declared path that climbs to another", "https://notes.example.com/join/../settings"],
		["the same path over http", "http://notes.example.com/join/k7"],
		["the same path on another port", "https://notes.example.com:8443/join/k7"],
		["the name of the host as a user", "https://notes.example.com@elsewhere.example/join/k7"],
		["text that is no link", "join/k7"],
	])("opens nothing for %s", (_, link) => {
		expect(linkPath(linked, link)).toBeUndefined();
	});
	it("opens nothing when the app declares no links", () => {
		expect(linkPath(notes.app, "https://notes.example.com/join/k7")).toBeUndefined();
	});
});

describe("a link with the app's scheme", () => {
	it.each([
		["com.example.notes://settings?tab=2#top", "/settings?tab=2#top"],
		["com.example.notes:///?log=home", "/?log=home"],
		["com.example.notes.debug://join/k7", "/join/k7"],
	])("%s opens %s", (link, path) => {
		expect(linkPath(linked, link)).toBe(path);
	});
	it.each([
		"com.example.notes:////elsewhere.example/join",
		"com.example.notes:///\\elsewhere.example/join",
		"com.example.notes://.//elsewhere.example/join",
		"com.example.notes://..//elsewhere.example/join",
		"com.example.notes://%2e//elsewhere.example/join",
	])("%s stays in the app", (link) => {
		expect(linkPath(linked, link)).toBe("/elsewhere.example/join");
	});
	it("opens nothing when the app declares no scheme, or for another app's", () => {
		expect(linkPath({ ...linked, id: "com.example.reader" }, "com.example.notes://settings")).toBeUndefined();
		expect(linkPath(notes.app, "com.example.notes://settings")).toBeUndefined();
	});
});

it("a site whose every path is declared still opens no other host", () => {
	const every: NativeApp = { ...linked, association: { ...notes.association, links: ["/*"] } };
	expect(linkPath(every, "https://notes.example.com//elsewhere.example/join")).toBe("/elsewhere.example/join");
});

describe("the link that a tap on a notification opens", () => {
	const pushed: NativeApp = { ...notes.app, id: "com.example.Notes", parts: { push: notes.parts.push } };

	it.each(["/", "/notes/fern?tab=water#top", "/caf%C3%A9"])("carries the route %s to the page", (route) => {
		expect(linkPath(pushed, pushLink(pushed, route))).toBe(route);
	});
	it("stays in the app when the route names another host", () => {
		expect(linkPath(pushed, pushLink(pushed, "//elsewhere.example/notes"))).toBe("/elsewhere.example/notes");
	});
	it("opens nothing in an app without the push part", () => {
		expect(linkPath(linked, pushLink(linked, "/notes/fern"))).toBeUndefined();
	});
});
