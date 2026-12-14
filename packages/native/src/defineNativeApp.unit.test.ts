import { describe, expect, it } from "vitest";
import { defineNativeApp } from "#defineNativeApp.ts";
import type { NativeApp } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";

describe("defineNativeApp", () => {
	it("answers an accepted declaration as it was written", () => {
		const app: NativeApp = {
			...notes.app,
			association: { ...notes.association, links: ["/", "/join/*", "/reset-password", "/help/getting-started"] },
		};

		expect(defineNativeApp(app)).toStrictEqual(app);
	});

	it.each(["notes", "com.example.my-notes", "com.example.my_notes", "com.2example.notes", "com.example.", "com.example.*"])(
		"refuses the id %s and names the field",
		(id) => {
			expect(() => defineNativeApp({ ...notes.app, id })).toThrow(/Expected an app id both stores accept[\s\S]*at \["id"\]/u);
		},
	);

	it.each(["native", "new", "int", "default", "package", "true", "false", "null"])("refuses an id with Java's word %s and names the word", (word) => {
		expect(() => defineNativeApp({ ...notes.app, id: `com.example.${word}` })).toThrow(
			new RegExp(`"${word}" is a word of the Java[\\s\\S]*at \\["id"\\]`, "u"),
		);
	});

	it.each(["com.example.News", "com.example.New", "com.example.interior"])("accepts the id %s, which only resembles one of Java's words", (id) => {
		expect(defineNativeApp({ ...notes.app, id }).id).toBe(id);
	});

	it.each([
		"",
		"notes.example.com",
		"http://notes.example.com",
		"https://Notes.example.com",
		"https://10.0.0.1",
		"https://user:password@notes.example.com",
		"https://notes.example.com/",
		"https://notes.example.com/app",
		"https://notes.example.com:0",
		"https://notes.example.com:443",
		"https://notes.example.com:08443",
		"https://notes.example.com:65536",
		"https://notes.example.com:99999",
		"https://notes.example.com?a=b",
		"https://notes.example.com#top",
	])("refuses the origin %j and names the field", (origin) => {
		expect(() => defineNativeApp({ ...notes.app, origin })).toThrow(/Expected an https origin[\s\S]*at \["origin"\]/u);
	});

	it.each(["https://notes.example.com:8443", "https://notes.example.com:65535"])("accepts the origin %s with its port", (origin) => {
		expect(defineNativeApp({ ...notes.app, origin }).origin).toBe(origin);
	});

	it.each(["ABCDE1234", "abcde12345", "ABCDE123456"])("refuses the Apple team %s and names the field", (appleTeam) => {
		expect(() => defineNativeApp({ ...notes.app, association: { ...notes.association, appleTeam } })).toThrow(
			/Expected an Apple team id[\s\S]*at \["association"\]\["appleTeam"\]/u,
		);
	});

	it.each([notes.certificate.toLowerCase(), notes.certificate.replaceAll(":", ""), notes.certificate.slice(3)])(
		"refuses the Play certificate %s and names its place in the list",
		(certificate) => {
			expect(() =>
				defineNativeApp({ ...notes.app, association: { ...notes.association, playCertificates: [notes.certificate, certificate] } }),
			).toThrow(/Expected a SHA-256 certificate fingerprint[\s\S]*at \["association"\]\["playCertificates"\]\[1\]/u);
		},
	);

	it.each(["/join*", "/*/edit", "/join/?", "/join?code=1", "/join#top", "/join//code", "/join code", "/$(lang)/join", "/caf%C3%A9"] as const)(
		"refuses the link %s and names its place in the list",
		(link) => {
			expect(() => defineNativeApp({ ...notes.app, association: { ...notes.association, links: ["/reset-password", link] } })).toThrow(
				/Expected an exact path[\s\S]*at \["association"\]\["links"\]\[1\]/u,
			);
		},
	);

	it.each([
		["background", "#fff", /Expected a color[\s\S]*at \["background"\]/u],
		["background", "navy", /Expected a color[\s\S]*at \["background"\]/u],
		["icon", "/pictures/icon.png", /Expected the path of a PNG file[\s\S]*at \["icon"\]/u],
		["mark", "native/mark.svg", /Expected the path of a PNG file[\s\S]*at \["mark"\]/u],
		["name", "", /Expected the name under the app's icon[\s\S]*at \["name"\]/u],
		["name", "Notes\n", /Expected the name under the app's icon[\s\S]*at \["name"\]/u],
	])("refuses the %s %j and names the field", (field, value, message) => {
		expect(() => defineNativeApp({ ...notes.app, [field]: value })).toThrow(message);
	});

	it("names every bad field and every key it does not know", () => {
		const misspelled = { ...notes.app, asociation: notes.association, id: "notes", origin: "http://notes.example.com" };

		expect(() => defineNativeApp(misspelled)).toThrow(/at \["id"\]/u);
		expect(() => defineNativeApp(misspelled)).toThrow(/at \["origin"\]/u);
		expect(() => defineNativeApp(misspelled)).toThrow(/at \["asociation"\]/u);
	});
});
