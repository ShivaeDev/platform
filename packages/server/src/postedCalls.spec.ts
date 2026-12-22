import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { onEveryAddress, signedIn, trustsProxy, withoutSessions } from "#test/notes-app/traits.ts";

const byProxy = { host: "internal.example", "x-forwarded-host": "notes.example", "x-forwarded-proto": "https" };
const REFUSED = "refused with 403";

notesApp.it(
	"another site, a page under another name, a form's JSON and a neighbour of the trusted proxy cannot post with alice's cookie, and her session is not even looked up",
	[signedIn("alice"), trustsProxy("127.0.0.2/31")],
	function* ({ posts, sessionLookups }) {
		yield* outcomes([
			["another site", () => posts("alice", { origin: "https://evil.example" }), REFUSED],
			["a page under another name", () => posts("alice", { host: "evil.example" }), REFUSED],
			["JSON", () => posts("alice", { "content-type": "application/json" }), REFUSED],
			["a claimed proxy", () => posts("alice", { ...byProxy, origin: "https://notes.example" }), REFUSED],
			["sessions looked up", () => sessionLookups(), []],
			["her own page", () => posts("alice", {}), "answered"],
		]);
	},
);

notesApp.it(
	"through a proxy inside a trusted range, alice's page posts its call, and another site and her page without https cannot",
	[signedIn("alice"), trustsProxy("192.0.2.1, 127.0.0.0/31, 2001:db8::/32")],
	function* ({ posts, sessionLookups }) {
		yield* outcomes([
			["another site", () => posts("alice", { ...byProxy, origin: "https://evil.example" }), REFUSED],
			["her page without https", () => posts("alice", { ...byProxy, origin: "http://notes.example" }), REFUSED],
			["sessions looked up", () => sessionLookups(), []],
			["her own page", () => posts("alice", { ...byProxy, origin: "https://notes.example" }), "answered"],
		]);
	},
);

notesApp.it(
	"an app without sessions answers this machine only, even when it listens on every address and is told to trust a proxy",
	[withoutSessions, onEveryAddress, trustsProxy("127.0.0.1")],
	function* ({ posts }) {
		yield* outcomes([
			["a page on this machine", () => posts("alice", {}), "answered"],
			["another site", () => posts("alice", { origin: "https://evil.example" }), REFUSED],
			["a page under another name", () => posts("alice", { host: "evil.example" }), REFUSED],
			["JSON", () => posts("alice", { "content-type": "application/json" }), REFUSED],
			["the proxy", () => posts("alice", { ...byProxy, origin: "https://notes.example" }), REFUSED],
		]);
	},
);

notesApp.it(
	"the app listens to this machine only until HOST or, before it, its config says otherwise, and it opens nothing while the proxy in front of it is unnamed or unreadable",
	[],
	function* ({ countsFromNow, openings, startsWith }) {
		const proxy = { "TRUSTED_PROXY": "10.0.0.1" };
		const missing = expect.stringMatching(/Set TRUSTED_PROXY.*peer IP addresses or CIDR ranges\./u);
		const addresses = "a comma-separated list of IPv4 or IPv6 addresses or CIDR ranges";
		yield* countsFromNow();
		yield* outcomes([
			["nothing set", () => startsWith({}), "listens on 127.0.0.1"],
			["HOST", () => startsWith({ ...proxy, "HOST": "0.0.0.0" }), "listens on 0.0.0.0"],
			["config over HOST", () => startsWith({ ...proxy, "HOST": "127.0.0.1" }, "0.0.0.0"), "listens on 0.0.0.0"],
			["config back to this machine", () => startsWith({ "HOST": "0.0.0.0" }, "127.0.0.1"), "listens on 127.0.0.1"],
			["services opened by those four", () => openings(), 4],
			["HOST without a proxy", () => startsWith({ "HOST": "0.0.0.0" }), missing],
			["config without a proxy", () => startsWith({}, "0.0.0.0"), missing],
			["a proxy by its name", () => startsWith({ "TRUSTED_PROXY": "proxy.example" }), `TRUSTED_PROXY holds "proxy.example"; it needs ${addresses}`],
			["an empty proxy", () => startsWith({ "TRUSTED_PROXY": "" }), `TRUSTED_PROXY holds ""; it needs ${addresses}`],
			["services opened by a refused start", () => openings(), 4],
		]);
	},
);
