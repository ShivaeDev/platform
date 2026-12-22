import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { mount } from "#test/better-auth/mount.ts";

mount.it("an auth declaration names each phone origin exactly, or its host does not start", [], function* ({ startDeclaring }) {
	yield* outcomes([
		["an exact origin", () => startDeclaring(["capacitor://localhost"]), "started"],
		["every origin", () => startDeclaring(["*"]), "failed with config error"],
		["a pattern", () => startDeclaring(["https://*.example"]), "failed with config error"],
		["a path", () => startDeclaring(["capacitor://localhost/path"]), "failed with config error"],
		["a query", () => startDeclaring(["https://localhost?query"]), "failed with config error"],
		["an opaque origin", () => startDeclaring(["null"]), "failed with config error"],
	]);
});
