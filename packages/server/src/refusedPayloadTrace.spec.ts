import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { refusesOrders } from "#test/app-host/refusesOrders.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"a refused RPC's payload is masked whole on every exported span and in its failure log, which still names the method",
	[collector(), refusesOrders],
	function* ({ callRpc, close, exportMentions, logMentions }) {
		yield* callRpc("saveOrder", { comment: "leave it by the side door" });

		yield* close();

		yield* outcomes([
			["failure exported", () => exportMentions("RPC failure", "saveOrder"), ["RPC failure", "saveOrder"]],
			["leaked payload", () => exportMentions("leave it by the side door"), []],
			["logged payload", () => logMentions("leave it by the side door"), []],
		]);
	},
);
