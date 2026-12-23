import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { manifestsDependencyPins } from "#rules/manifestsDependencyPins.ts";
import { repositoryHas, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

const PINNED = {
	alias: "npm:@effect/core@4.0.6",
	exact: "4.0.6",
	prerelease: "4.0.6-rc.1+build.2",
	sibling: "workspace:*",
};

const UNPINNED = {
	"any": "*",
	"at-least": ">=4.0.6",
	"caret": "^4.0.6",
	"catalog-without-workspace": "catalog:",
	"file": "file:../effect",
	"git": "git+https://example.com/effect.git",
	"latest": "latest",
	"link": "link:../effect",
	"ranged-alias": "npm:effect@^4.0.6",
	"short": "4.0",
	"tilde": "~4.0.6",
};

ruleStory.it(
	"every dependency that is not pinned to one npm version is reported, in each section of the manifest",
	[
		repositoryHas({
			content: JSON.stringify({
				dependencies: { ...PINNED, ...UNPINNED },
				devDependencies: { ...PINNED, vitest: "^5.0.0" },
				optionalDependencies: { ...PINNED, fsevents: "^2.0.0" },
				peerDependencies: { ...PINNED, react: "^19.0.0" },
			}),
			path: "package.json",
		}),
	],
	function* ({ check, findings, messages }) {
		yield* check(manifestsDependencyPins);

		yield* withMatchers((expect) =>
			outcomes([
				[
					"reported",
					() => findings(),
					[
						...Object.keys(UNPINNED).map((name) => `dependencies.${name}`),
						"devDependencies.vitest",
						"optionalDependencies.fsevents",
						"peerDependencies.react",
					].map((subject) => ({ file: "package.json", message: expect.any(String), subject })),
				],
				[
					"advice",
					() => messages(),
					expect.arrayContaining([
						'dependencies entry "caret: ^4.0.6" must pin an exact npm version, including for npm aliases. Use "workspace:" for workspace dependencies; replace "file:" and "link:" with npm versions or workspace/catalog references.',
						expect.stringContaining(
							'"catalog-without-workspace: catalog:" must use "catalog:" (or a named catalog) with an entry for this dependency',
						),
					]),
				],
			]),
		);
	},
);

const CATALOGS = {
	"packages/app/package.json": '{ "dependencies": { "effect": "catalog:", "react": "catalog:web", "sibling": "workspace:*" } }',
	"packages/misnamed/package.json": `// reported: "react: catalog:mobile" must use "catalog:" (or a named catalog) with an entry for this dependency
{ "dependencies": { "react": "catalog:mobile" } }`,
	"packages/missing/package.json": `// reported: "react: catalog:" must use "catalog:" (or a named catalog) with an entry for this dependency
{ "dependencies": { "react": "catalog:" } }`,
	"packages/pinned/package.json": `// reported: "effect: 4.0.6" must use "catalog:" (or a named catalog) with an entry for this dependency
{ "dependencies": { "effect": "4.0.6" } }`,
	"pnpm-workspace.yaml": `packages: [packages/*]
"catalog": # default versions
  "effect": "npm:effect@4.0.6" # pinned
  vite: ^8.0.0 // reported: "vite: ^8.0.0" is not an exact version. Pin one version, including for npm aliases.
"catalogs": # named versions
  web:
    react: 19.2.0
    react-dom: ^19.2.0 // reported: "react-dom: ^19.2.0" is not an exact version. Pin one version, including for npm aliases.
`,
};

ruleStory.it(
	"a workspace with catalogs pins each version there once, and its packages refer to the catalog",
	[repositoryShows(CATALOGS)],
	function* ({ check, marked }) {
		yield* check(manifestsDependencyPins);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(CATALOGS));
	},
);

const UNREADABLE_CATALOGS = {
	"pnpm-workspace.yaml": `catalog: { effect: ^4.0.6 } // reported: Write catalogs as indented block mappings
catalogs:
  inline: { effect: ^4.0.6 } // reported: Write this named catalog as an indented block mapping
  merged:
    <<: *shared // reported: Write this catalog entry as a name and an exact version in an indented block mapping.
`,
};

ruleStory.it(
	"a catalog in a form whose versions cannot be checked is reported instead of passing",
	[repositoryShows(UNREADABLE_CATALOGS)],
	function* ({ check, marked }) {
		yield* check(manifestsDependencyPins);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(UNREADABLE_CATALOGS));
	},
);

ruleStory.it(
	"a package that runs Quality by itself uses the nearest workspace's catalog and no catalog above it",
	[
		repositoryHas(
			{ content: "catalog:\n  effect: ^4.0.6\n", path: "pnpm-workspace.yaml" },
			{ content: '{ "dependencies": { "effect": "catalog:" } }', path: "packages/app/package.json" },
			{ content: '{ "dependencies": { "effect": "4.0.6" } }', path: "packages/independent/package.json" },
			{ content: "packages: []\n", path: "packages/independent/pnpm-workspace.yaml" },
		),
	],
	function* ({ check }) {
		yield* outcomes([
			[
				"package of the workspace",
				() => check(manifestsDependencyPins, undefined, "packages/app"),
				[
					{
						file: "../../pnpm-workspace.yaml",
						line: 2,
						message: 'Catalog entry "effect: ^4.0.6" is not an exact version. Pin one version, including for npm aliases.',
					},
				],
			],
			["package with a workspace file of its own", () => check(manifestsDependencyPins, undefined, "packages/independent"), []],
		]);
	},
);
