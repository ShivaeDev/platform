import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { hasRole, keptJournal, signedIn, wrote } from "#test/notes-app/traits.ts";

notesApp.it(
	"after alice signs out, her open page ends at the next change without showing it and her next read is refused, while bob's page shows the change",
	[signedIn("alice", "bob"), hasRole("alice", "reviewer"), hasRole("bob", "reviewer")],
	function* ({ ended, reads, shown, signsOut, watches, writes }) {
		yield* watches("alice", "every note");
		yield* watches("bob", "every note");

		yield* signsOut("alice");
		yield* writes("bob", "Call mum");

		yield* outcomes([
			["alice's page", () => ended("alice", "every note"), ["reviewer reviewer: ", "failed with unauthorized"]],
			["alice's next read", () => reads("alice", "every note"), "failed with unauthorized"],
			["bob's page", () => shown("bob", "every note"), ["reviewer reviewer: ", "reviewer reviewer: Call mum"]],
		]);
	},
);

notesApp.it(
	"when alice signs out and nothing changes, all four of her open views and her phone's socket end at the next check, which looks up each session once and leaves bob's phone connected",
	[signedIn("alice", "alice's phone", "bob's phone"), hasRole("alice", "owner"), wrote("alice", "Buy milk"), keptJournal("alice", "Run 5k")],
	function* ({ ended, revalidationPasses, sessionLookups, shown, signsOut, socketClosed, socketsOpened, watches }) {
		for (const view of ["notes", "every note", "journal", "theme"] as const) {
			yield* watches("alice", view);
		}
		yield* watches("alice's phone", "notes");
		yield* watches("bob's phone", "notes");
		yield* signsOut("alice");
		yield* signsOut("alice's phone");

		yield* revalidationPasses();

		yield* outcomes([
			["her notes", () => ended("alice", "notes"), ["Buy milk", "failed with unauthorized"]],
			["every note", () => ended("alice", "every note"), ["owner owner: Buy milk", "failed with unauthorized"]],
			["her journal", () => ended("alice", "journal"), ["alice: Run 5k", "failed with unauthorized"]],
			["her theme", () => ended("alice", "theme"), ["alice's theme is not chosen", "failed with unauthorized"]],
			["her phone's socket", () => socketClosed("alice's phone"), "closed with 1008: Authentication required"],
			["sessions looked up", () => sessionLookups(), ["alice", "alice's phone", "bob's phone"]],
			["bob's phone", () => shown("bob's phone", "notes"), ["nothing yet"]],
			["sockets it opened", () => socketsOpened("bob's phone"), 1],
		]);
	},
);

notesApp.it(
	"what alice left open in a browser and on a phone ends at the next check once bob has signed in there",
	[signedIn("alice", "alice's phone"), wrote("alice", "Buy milk")],
	function* ({ ended, revalidationPasses, signsIn, socketClosed, watches }) {
		for (const device of ["alice", "alice's phone"]) {
			yield* watches(device, "notes");
			yield* signsIn("bob", device);
		}

		yield* revalidationPasses();

		yield* outcomes([
			["her page", () => ended("alice", "notes"), ["Buy milk", "failed with unauthorized"]],
			["the phone's socket", () => socketClosed("alice's phone"), "closed with 1008: Authentication required"],
		]);
	},
);

notesApp.it(
	"when the session store goes down, alice's next read and a page she opens now say so, her open page ends with that reason and her phone's socket closes as unavailable",
	[signedIn("alice", "alice's phone", "alice's tablet"), wrote("alice", "Buy milk")],
	function* ({ ended, reads, revalidationPasses, socketClosed, storeGoesDown, watches }) {
		yield* watches("alice", "notes");
		yield* watches("alice's phone", "notes");
		yield* storeGoesDown();

		yield* revalidationPasses();

		yield* outcomes([
			["open page", () => ended("alice", "notes"), ["Buy milk", "failed with auth unavailable"]],
			["next read", () => reads("alice", "notes"), "failed with auth unavailable"],
			["a page she opens now", () => reads("alice's tablet", "notes"), "failed with auth unavailable"],
			["phone's socket", () => socketClosed("alice's phone"), "closed with 1011: Authentication unavailable"],
		]);
	},
);
