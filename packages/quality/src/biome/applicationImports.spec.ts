import { generatedApplication } from "#test/applicationFiles.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const BROUGHT = [
	{ content: 'import { repository } from "@shivaedev/sql/repository.ts";\n\nexport const app = repository;\n', path: "src/app.ts" },
	{ content: 'import { story } from "@shivaedev/test/story.ts";\n\nexport const checked = story;\n', path: "src/app.test.ts" },
];

const UNKNOWN_PACKAGE = { content: 'import { users } from "@shivaedev/admin/users.ts";\n\nexport const listed = users;\n', path: "src/admin.ts" };

const TEST_PIECE_IN_PRODUCTION = {
	content: 'import { story } from "@shivaedev/test/story.ts";\n\nexport const shipped = story;\n',
	path: "src/shipped.ts",
};

biomeStory.it(
	"an application imports what its entry packages bring, test-only packages from tests alone, and no package that nothing brings",
	[presetInstalled(), repositoryHas(...generatedApplication, ...BROUGHT, UNKNOWN_PACKAGE, TEST_PIECE_IN_PRODUCTION)],
	function* ({ checks, reported }) {
		yield* checks();

		yield* assertThat(yield* reported("lint/correctness/noUndeclaredDependencies"), (actual) =>
			actual.toEqual(["src/admin.ts:1", "src/shipped.ts:1"]),
		);
	},
);
