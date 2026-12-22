import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { onUnlistedAddress, signedIn, trustsProxy, wrote } from "#test/notes-app/traits.ts";

const REFUSED = "closed with 1008: Authentication required";

notesApp.it(
	"alice's phone, which signs in with its socket's first message, shows her notes and the one she writes later in her browser",
	[signedIn("alice", "alice's phone"), wrote("alice", "Buy milk")],
	function* ({ shown, socketsOpened, watches, writes }) {
		yield* watches("alice's phone", "notes");

		yield* writes("alice", "Call mum");

		yield* outcomes([
			["her phone", () => shown("alice's phone", "notes"), ["Buy milk", "Buy milk, Call mum"]],
			["sockets it opened", () => socketsOpened("alice's phone"), 1],
		]);
	},
);

notesApp.it(
	"a phone's socket is closed before the app hears from it when it says nothing, sends something unreadable or far too long, or names nobody's session",
	[signedIn("alice's phone")],
	function* ({ noticed, phoneSaysNothing, phoneSends }) {
		yield* outcomes([
			["nothing for five seconds", () => phoneSaysNothing(), REFUSED],
			["something unreadable", () => phoneSends("something unreadable", "not JSON"), REFUSED],
			[
				"alice's credential in a frame far too long",
				() => phoneSends("alice's credential and nine thousand spaces", `{ "_tag": "Authenticate", "token": "alice's%20phone" ${" ".repeat(9000)}}`),
				REFUSED,
			],
			["nobody's session", () => phoneSends("a credential of nobody", '{ "_tag": "Authenticate", "token": "mallory" }'), REFUSED],
			["what the app noticed", () => noticed(), []],
		]);
	},
);

const byProxy = { host: "internal.example", "x-forwarded-host": "notes.example", "x-forwarded-proto": "https" };

notesApp.it(
	"another site cannot open a socket with alice's cookie, nor can somebody who only claims to be the app's proxy, and her page at an address the app does not list is forbidden each call and live view",
	[signedIn("alice", "alice's tablet"), onUnlistedAddress("alice's tablet")],
	function* ({ ended, opensSocket, reads, watches }) {
		yield* watches("alice's tablet", "theme");

		yield* outcomes([
			["her own page", () => opensSocket("alice", {}), "opened"],
			["another site", () => opensSocket("alice", { origin: "https://evil.example" }), "refused with 403"],
			["a claimed proxy", () => opensSocket("alice", { ...byProxy, origin: "https://notes.example" }), "refused with 403"],
			["a call from an unlisted address", () => reads("alice's tablet", "theme"), "failed with forbidden"],
			["a live view from there", () => ended("alice's tablet", "theme"), ["failed with forbidden"]],
		]);
	},
);

notesApp.it(
	"through the proxy the app trusts, alice's page opens its socket and another site still cannot",
	[signedIn("alice"), trustsProxy("127.0.0.1")],
	function* ({ opensSocket }) {
		yield* outcomes([
			["her own page", () => opensSocket("alice", { ...byProxy, origin: "https://notes.example" }), "opened"],
			["another site", () => opensSocket("alice", { ...byProxy, origin: "https://evil.example" }), "refused with 403"],
		]);
	},
);
