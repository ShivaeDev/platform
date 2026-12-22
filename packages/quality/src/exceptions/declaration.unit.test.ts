import { describe, expect, it } from "vitest";
import { decodeExceptions } from "#exceptions/declaration.ts";

const REASON = "The parser owns the external format.";
const PARSER = ["src/parse.ts"];
const ANY = "biome/lint/suspicious/noExplicitAny";

describe("decodeExceptions", () => {
	it.each([
		["a Quality rule and one Biome rule for one file", { files: PARSER, rules: ["comments/no-jsdoc", ANY] }],
		["every file but a named generated folder for biome/files/includes", { files: ["**", "!**/test/generated"], rules: ["biome/files/includes"] }],
	])("accepts %s", (_, entry) => {
		expect(decodeExceptions([{ ...entry, reason: REASON }])).toMatchObject({ _tag: "Valid" });
	});

	it.each([
		["a blank reason", { files: PARSER, reason: " ", rules: ["comments/no-jsdoc"] }],
		["a glob for a Quality rule", { files: ["src/*.ts"], rules: ["comments/no-jsdoc"] }],
		["a path outside the repository", { files: ["../parse.ts"], rules: ["comments/no-jsdoc"] }],
		["a glob for a Biome rule", { files: ["src/*.ts"], rules: [ANY] }],
		["a folder for a Biome rule", { files: ["src"], rules: [ANY] }],
		["a subject on a Biome rule", { files: PARSER, rules: [ANY], subject: "any" }],
		["all of Biome's lint rules", { files: PARSER, rules: ["biome/lint"] }],
		["a whole Biome group", { files: PARSER, rules: ["biome/lint/suspicious"] }],
		["a Biome domain", { files: PARSER, rules: ["biome/lint/domains/react"] }],
		["Biome's formatter", { files: PARSER, rules: ["biome/format"] }],
		["biome/files/includes for one folder", { files: ["src/**"], rules: ["biome/files/includes"] }],
		["biome/files/includes that leaves out every file", { files: ["**", "!**"], rules: ["biome/files/includes"] }],
		["biome/files/includes that leaves out a kind of file", { files: ["**", "!**/*.ts"], rules: ["biome/files/includes"] }],
		["biome/files/includes that leaves out one file", { files: ["**", "!src/a.ts"], rules: ["biome/files/includes"] }],
		["biome/files/includes that leaves out folders by a pattern", { files: ["**", "!**/src/generated*"], rules: ["biome/files/includes"] }],
		["biome/files/includes that climbs out of a folder", { files: ["**", "!**/src/../generated"], rules: ["biome/files/includes"] }],
	])("refuses %s", (_, entry) => {
		expect(decodeExceptions([{ reason: REASON, ...entry }])).toMatchObject({ _tag: "Invalid" });
	});
});
