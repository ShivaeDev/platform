import { httpStatus } from "#rules/stories/httpStatus.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const BRANCHES = `import * as HttpStatus from "effect/http/HttpStatus";
if (error.status === 404) recover(); // reported
if (error.status === HttpStatus.fromLiteral("NotFound")) recover(); // reported
const missing = 404 === error["status"]; // reported
if (HttpStatus.fromLiteral("Forbidden") === error["status"]) deny(); // reported
if (error.status >= 500) retry(); // reported
if ([401, 403].includes(error.status)) deny(); // reported
if ([HttpStatus.fromLiteral("Unauthorized")].includes(error.status)) deny(); // reported
switch (error.status) {
	case 409: // reported
	case HttpStatus.fromLiteral("Gone"): // reported
		merge();
}

if (error._tag === "OrderMissing") recover();
if (response.status === 204) finish();
if (response.status === HttpStatus.fromLiteral("NotModified")) reuse();
if (processResult.status !== 0) fail();
`;

const FILES = ["src/http/orders.ts", "src/orders.ts"].map((path) => ({ content: BRANCHES, path }));

ruleStory.it(
	"boundaries/http-status reports every branch on an HTTP error status, by number or by name and in every folder, and accepts error tags, success statuses and process exit statuses",
	[repositoryHas(...FILES)],
	function* ({ check, locations }) {
		yield* check(httpStatus);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(...FILES)));
	},
);
