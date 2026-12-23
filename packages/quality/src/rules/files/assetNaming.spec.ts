import { otherNames } from "#rules/files/otherNames.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const REPOSITORY = {
	".github/PULL_REQUEST_TEMPLATE.md": "",
	".prettierrc.json": "",
	"AGENTS.md": "",
	"ARCHITECTURE.md": "",
	"assets/Logo_Dark.png": '// reported: "Logo_Dark.png" is named in kebab-case, such as release-notes.md.',
	"assets/logo-dark.png": "",
	"assets/ToolData.json": '// reported: "ToolData.json" is named in kebab-case, such as release-notes.md.',
	"biome/plugins/effect-fn-spans.grit": "",
	"biome/plugins/effectFnSpans.grit": '// reported: "effectFnSpans.grit" is named in kebab-case, such as release-notes.md.',
	"content/forest_path___clearing.json": '// reported: "forest_path___clearing.json" is content, so it is named in snake_case',
	"content/forest_path__clearing.json": "",
	"content/forest_path.json": "",
	"content/forest-path.json": '// reported: "forest-path.json" is content, so it is named in snake_case, such as forest_path.json',
	"content/LICENSE": "",
	"DESIGN.md": "",
	"docs/ReleaseNotes.md":
		'// reported: "ReleaseNotes.md" is named in kebab-case, such as release-notes.md. Only conventional names such as README.md and CHANGELOG.md are upper case.',
	"docs/upgrade-1.2.md": "",
	"GLOSSARY.md": "",
	"prisma/contract.prisma": "",
	"prisma/Schema.prisma": '// reported: "Schema.prisma" is a Prisma schema, so it is named in camelCase, such as schema.prisma.',
	"README.md": "",
};

ruleStory.it(
	"files/other-names tells an author how a misnamed document, asset or content file is called",
	[repositoryShows(REPOSITORY)],
	function* ({ check, marked }) {
		yield* check(otherNames, { content: [{ glob: "content/", reason: "Content identifiers follow the content format." }] });

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(REPOSITORY));
	},
);
