import { folderNames } from "#rules/files/folderNames.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const PACKAGES = {
	"apps/web": "web",
	"packages/glass/client": "@demo/glass-client",
	"packages/glass/server": "@demo/glass-client",
	"packages/server/domains/agents": "@demo/domain-agents",
	"packages/ui": "@demo/ui-kit",
};

const FILES = [
	".storybook/main.ts",
	"apps/web/src/Dialog.tsx",
	"apps/web/src/Dialog/parts.tsx",
	"apps/web/src/internal/receive.ts",
	"apps/web/src/internals/schedule.ts",
	"apps/web/src/Panel/Panel.tsx",
	"apps/web/src/testSupport/seed.ts",
	"apps/web/src/Toolbar/button.tsx",
	"content/forest_path/intro.json",
	"content/Forest-Path/intro.json",
	"packages/ui/ui.ts",
];

ruleStory.it(
	"files/folder-names lets a reader find a package, a module, content or grouped files by the name of its folder",
	[
		repositoryHas(
			...Object.entries(PACKAGES).map(([folder, name]) => ({ content: JSON.stringify({ name }), path: `${folder}/package.json` })),
			...FILES.map((path) => ({ content: "", path })),
		),
	],
	function* ({ check, findings }) {
		yield* check(folderNames, { content: [{ glob: "content/", reason: "Content identifiers follow the content format." }] });

		yield* assertThat(yield* findings(), (actual) =>
			actual.toEqual([
				{
					file: "apps/web/src/Toolbar",
					message:
						'"Toolbar" is PascalCase but holds no Toolbar.ts or Toolbar.tsx. A PascalCase folder is a module named after its main file: add that file, or name the folder in kebab-case.',
				},
				{
					file: "apps/web/src/internal",
					message:
						'A folder named "internal" implies privacy that export maps do not enforce. Move its files into the parent folder or a folder named after their job.',
				},
				{
					file: "apps/web/src/testSupport",
					message:
						'"testSupport" groups files, so it is named in kebab-case, such as test-support/. A folder named after a file beside or inside it is a module and takes that file\'s name.',
				},
				{ file: "content/Forest-Path", message: '"Forest-Path" holds content, so it is named in snake_case, such as forest_path/.' },
				{
					file: "packages/glass/server",
					message:
						'The folder of the package @demo/glass-client must match a trailing run of its folder path joined with "-" as "glass-client", with each segment singular or plural.',
				},
				{
					file: "packages/ui",
					message:
						'The folder of the package @demo/ui-kit must match a trailing run of its folder path joined with "-" as "ui-kit", with each segment singular or plural.',
				},
			]),
		);
	},
);
