import { expect } from "vitest";
import { recordClientStory } from "#test/record-client/story.ts";

const NO_SESSION = "failed with no session";

for (const [description, page, journal] of [
	["a client made before its host was named connects there with the host's credential", { hostCredential: "coach" }, "coach: "],
	["a client's own bearerToken wins over the named host's", { bearerToken: "dana", hostCredential: "coach" }, "dana: "],
	["a client whose own url is on the named host presents the host's credential", { hostCredential: "coach", url: "this host" }, "coach: "],
	[
		"a client whose own url is on another host than the named one never presents the named host's credential",
		{ hostCredential: "coach", named: "https://notes.example.com", url: "this host" },
		NO_SESSION,
	],
	["a client of a host named without sessions presents no credential", { hostCredential: "no sessions" }, NO_SESSION],
] as const) {
	recordClientStory.it(description, [], function* ({ journalInBundle }) {
		expect(yield* journalInBundle(page)).toBe(journal);
	});
}

recordClientStory.it("a client's own Effect client connects to the named host too", [], function* ({ shelve, titlesOverEffectClient }) {
	yield* shelve("Dune");

	expect(yield* titlesOverEffectClient()).toBe("Dune");
});

for (const use of ["query", "Effect client"] as const) {
	recordClientStory.it(
		`outside a page, the first ${use} of a client without url, protocol or a named host fails with how to give it one`,
		[],
		function* ({ firstUseOutsidePage }) {
			expect(yield* firstUseOutsidePage(use)).toContain(
				"This client does not know its host, because it runs outside a page.\nhelp: Pass url or protocol to makeClient, or name the host with nameHost",
			);
		},
	);
}
