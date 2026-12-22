import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { badgeListed, loggingWebEffect } from "#test/defined-modules/hostTraits.ts";
import { definedModulesHost } from "#test/defined-modules/story.ts";

definedModulesHost.it(
	"a password, a model-marked address and a badge the app lists are masked in a log the web Effect writes, in a log from a fiber it forked and in a log through a context it captured, as in a served operation's log",
	[loggingWebEffect, badgeListed],
	function* ({ capturedContextLog, constructionLog, forkedFiberLog, joinMember, loggedMember, showMember }) {
		yield* joinMember("alice", "1 Elm Street");
		yield* showMember(1);

		yield* outcomes([
			["web Effect's log", () => constructionLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["forked fiber's log", () => forkedFiberLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["captured context's log", () => capturedContextLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["served operation's log", () => loggedMember(), { address: "<redacted>", id: 1, name: "alice", passcode: "<redacted>" }],
		]);
	},
);
