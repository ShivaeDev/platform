import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { hasRole, signedIn } from "#test/notes-app/traits.ts";

const UNAVAILABLE = "failed with auth unavailable";

notesApp.it(
	"after alice signs out, what she has open in her browser and on her phone ends at the next change without showing it and her next read is refused, while bob's page shows the change",
	[signedIn("alice", "alice's phone", "bob"), hasRole("alice", "reviewer"), hasRole("bob", "reviewer")],
	function* ({ ended, reads, shown, signsOut, watches, writes }) {
		for (const device of ["alice", "alice's phone", "bob"]) {
			yield* watches(device, "every note");
		}

		yield* signsOut("alice");
		yield* signsOut("alice's phone");
		yield* writes("bob", "Call mum");

		const gone = ["reviewer reviewer: ", "failed with unauthorized"];
		yield* outcomes([
			["alice's page", () => ended("alice", "every note"), gone],
			["her phone", () => ended("alice's phone", "every note"), gone],
			["alice's next read", () => reads("alice", "every note"), "failed with unauthorized"],
			["her phone's next read", () => reads("alice's phone", "every note"), "failed with unauthorized"],
			["bob's page", () => shown("bob", "every note"), ["reviewer reviewer: ", "reviewer reviewer: Call mum"]],
		]);
	},
);

notesApp.it(
	"what olivia left open in a browser and on a phone ends at the next change once bob has signed in there, although he may read it too",
	[signedIn("alice", "olivia", "olivia's phone"), hasRole("olivia", "owner"), hasRole("bob", "owner")],
	function* ({ ended, signsIn, watches, writes }) {
		for (const device of ["olivia", "olivia's phone"]) {
			yield* watches(device, "every note");
			yield* signsIn("bob", device);
		}

		yield* writes("alice", "Buy milk");

		yield* outcomes([
			["her page", () => ended("olivia", "every note"), ["owner owner: ", "failed with unauthorized"]],
			["the phone", () => ended("olivia's phone", "every note"), ["owner owner: ", "failed with unauthorized"]],
		]);
	},
);

notesApp.it(
	"while the session store is down, alice's next read says so, and so does what she opens now in a browser or on her phone",
	[signedIn("alice", "alice's phone", "alice's tablet")],
	function* ({ reads, storeGoesDown, watches }) {
		yield* watches("alice", "notes");
		yield* storeGoesDown();

		yield* outcomes([
			["next read", () => reads("alice", "notes"), UNAVAILABLE],
			["her tablet", () => reads("alice's tablet", "notes"), UNAVAILABLE],
			["her phone", () => reads("alice's phone", "notes"), UNAVAILABLE],
		]);
	},
);
