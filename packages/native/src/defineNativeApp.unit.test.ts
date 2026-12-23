import { describe, expect, it } from "vitest";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

describe("defineNativeApp", () => {
	it("answers an accepted declaration as it was written", () => {
		const app = {
			...notes.app,
			association: { ...notes.association, links: ["/", "/join/*", "/reset-password", "/help/getting-started"] },
			ios: notes.ios,
			parts: notes.parts,
		} as const;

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

	it("refuses a color of the tab bar that is none and names its place", () => {
		const { dark, light } = notes.parts.tabBar;

		expect(() => defineNativeApp({ ...notes.app, parts: { tabBar: { dark, light: { ...light, tint: "green" } } } })).toThrow(
			/Expected a color[\s\S]*at \["parts"\]\["tabBar"\]\["light"\]\["tint"\]/u,
		);
	});

	it.each(["NSCameraUsage", "CameraUsageDescription", "nsCameraUsageDescription", "NSUsageDescription"])(
		"refuses the purpose string %s and names it",
		(name) => {
			expect(() => defineNativeApp({ ...notes.app, ios: { purposes: { [name]: "Notes scans a barcode into a note." } } })).toThrow(
				new RegExp(String.raw`Expected the name of a purpose string[\s\S]*at \["ios"\]\["purposes"\]\["${name}"\]`, "u"),
			);
		},
	);

	it("accepts NFCReaderUsageDescription, the one purpose string whose name has no NS", () => {
		const ios = { purposes: { "NFCReaderUsageDescription": "Notes reads a tag into a note." } };

		expect(defineNativeApp({ ...notes.app, ios }).ios).toStrictEqual(ios);
	});

	it.each(["", " Notes scans a barcode.", "Notes scans\na barcode."])("refuses the purpose text %j and names its purpose string", (text) => {
		expect(() => defineNativeApp({ ...notes.app, ios: { purposes: { "NSCameraUsageDescription": text } } })).toThrow(
			/Expected the sentence iOS shows the person[\s\S]*at \["ios"\]\["purposes"\]\["NSCameraUsageDescription"\]/u,
		);
	});

	it.each(["com.apple.developer.health kit", "com..apple.developer.healthkit", "com.apple.developer.healthkit.", ""])(
		"refuses the entitlement %j and names it",
		(name) => {
			const place = JSON.stringify(name).replaceAll(".", String.raw`\.`);

			expect(() => defineNativeApp({ ...notes.app, ios: { entitlements: { [name]: true } } })).toThrow(
				new RegExp(String.raw`Expected the name of an entitlement[\s\S]*at \["ios"\]\["entitlements"\]\[${place}\]`, "u"),
			);
		},
	);

	it("refuses the associated domains as an entitlement and points to the association, which writes them", () => {
		expect(() =>
			defineNativeApp({ ...notes.app, ios: { entitlements: { "com.apple.developer.associated-domains": ["applinks:notes.example.com"] } } }),
		).toThrow(/comes from association[\s\S]*at \["ios"\]\["entitlements"\]\["com\.apple\.developer\.associated-domains"\]/u);
	});

	it.each(["", "/widgets", "../widgets", "native/widgets/", 'native/"widgets"', "native/my widgets"])(
		"refuses the folder of widgets %j and names the field",
		(widgets) => {
			expect(() => defineNativeApp({ ...notes.app, ios: { widgets } })).toThrow(/Expected the path of a folder[\s\S]*at \["ios"\]\["widgets"\]/u);
		},
	);

	it("refuses the Keychain's groups as an entitlement beside the widgets, which write them", () => {
		const ios = { entitlements: { "keychain-access-groups": ["group"] }, widgets: "native/widgets" };

		expect(() => defineNativeApp({ ...notes.app, ios })).toThrow(/keychain-access-groups comes from ios\.widgets/u);
	});

	it("refuses a key under ios that it does not know", () => {
		const misspelled = { ...notes.ios, purpose: notes.ios.purposes };

		expect(() => defineNativeApp({ ...notes.app, ios: misspelled })).toThrow(/at \["ios"\]\["purpose"\]/u);
	});

	it("names every bad field and every key it does not know", () => {
		const misspelled = { ...notes.app, asociation: notes.association, id: "notes", origin: "http://notes.example.com" };

		expect(() => defineNativeApp(misspelled)).toThrow(/at \["id"\]/u);
		expect(() => defineNativeApp(misspelled)).toThrow(/at \["origin"\]/u);
		expect(() => defineNativeApp(misspelled)).toThrow(/at \["asociation"\]/u);
	});
});
