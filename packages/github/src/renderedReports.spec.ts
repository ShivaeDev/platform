import { expect } from "vitest";
import { github } from "#test/github.ts";
import { LONG_REPORT, REPORT } from "#test/renderedReports.ts";

github.it("a report rendered from hostile text reaches the pull request comment unchanged", [], function* ({ commentsOnPullRequest, postReport }) {
	yield* postReport({ body: REPORT, marker: "report" });

	expect(yield* commentsOnPullRequest()).toStrictEqual([`coverage[bot]: <!-- report -->\n${REPORT}`]);
});

github.it("a 20,000-row report reaches the outbound comment unchanged with its marker", [], function* ({ commentMutations, postReport }) {
	yield* postReport({ body: LONG_REPORT, marker: "report" });

	expect(yield* commentMutations()).toStrictEqual([
		{ body: { body: `<!-- report -->\n${LONG_REPORT}` }, method: "POST", path: "/repos/acme/widgets/issues/1/comments" },
	]);
});
