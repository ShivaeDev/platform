import { expect } from "vitest";
import { github } from "#test/github.ts";

github.it("an owner holding a path traversal stays in its own path segment for reports", [], function* ({ postReportToRepositoryNamed, requests }) {
	yield* postReportToRepositoryNamed("acme/../evil");

	expect(yield* requests()).toStrictEqual(["GET /repos/acme%2F..%2Fevil/widgets/issues/1/comments 404"]);
});
