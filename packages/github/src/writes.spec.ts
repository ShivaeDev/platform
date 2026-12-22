import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { github } from "#test/github.ts";
import { commentBy } from "#test/traits.ts";

github.it(
	"an issue is opened, retitled and labelled, and its labels are removed again",
	[],
	function* ({ issue, labelIssue, openIssue, removeLabels, retitleIssue }) {
		yield* outcomes([
			["open", () => openIssue("Fix the build"), { number: 6, title: "Fix the build" }],
			["retitle", () => retitleIssue("Fix the release"), { number: 6, title: "Fix the release" }],
			["label", () => labelIssue("bug", "ready"), [{ name: "bug" }, { name: "ready" }]],
			["issue at GitHub", () => issue(), { labels: ["bug", "ready"], title: "Fix the release" }],
			["remove labels", () => removeLabels(), undefined],
			["issue at GitHub", () => issue(), { labels: [], title: "Fix the release" }],
		]);
	},
);

github.it(
	"a second coverage report edits the first one, although it is on the second page of comments",
	[commentBy("alice", "Looks good"), commentBy("alice", "One question")],
	function* ({ comments, report }) {
		const discussion = ["alice: Looks good", "alice: One question"];
		yield* report("90%");
		yield* outcomes([["comments", () => comments(), [...discussion, "widgets[bot]: <!-- coverage -->\n90%"]]]);

		yield* report("95%");
		yield* outcomes([["comments", () => comments(), [...discussion, "widgets[bot]: <!-- coverage -->\n95%"]]]);
	},
);

const MARKED = "<!-- coverage -->\n80%";
const QUOTED = `> ${MARKED}`;

github.it(
	"an App's report leaves alone what a person or another App wrote with the same marker, and a comment of its own that only quotes it",
	[commentBy("alice", MARKED), commentBy("alice through the App", MARKED), commentBy("another App", MARKED), commentBy("the App", QUOTED)],
	function* ({ comments, report }) {
		const untouched = [`alice: ${MARKED}`, `alice: ${MARKED}`, `another[bot]: ${MARKED}`, `widgets[bot]: ${QUOTED}`];
		yield* report("90%", { asApp: true });
		yield* report("95%", { asApp: true });

		yield* outcomes([["comments", () => comments(), [...untouched, "widgets[bot]: <!-- coverage -->\n95%"]]]);
	},
);
