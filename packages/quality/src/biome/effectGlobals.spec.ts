import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { effectRootImports } from "#test/effectRootImports.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHADOWED = "lint/suspicious/noShadowRestrictedNames";

const EFFECT_MODULES = {
	content: ['import { Array, Boolean, Number, String } from "effect";', "export const modules = [Array, Boolean, Number, String];"]
		.join("\n")
		.concat("\n"),
	path: "src/modules.ts",
};

const SHADOWING = [
	{ content: "const Array = [1];\nexport const items = Array;\n", path: "src/constant.ts" },
	{ content: 'import Array from "effect";\nexport const effect = Array;\n', path: "src/default.ts" },
	{ content: 'import { Array } from "./array.ts";\nexport const items = Array;\n', path: "src/foreign.ts" },
	{ content: 'import * as Array from "effect";\nexport const effect = Array;\n', path: "src/namespace.ts" },
	{ content: "export function parse(String: unknown) {\n\treturn String;\n}\n", path: "src/parameter.ts" },
	{ content: 'import { Chunk as Array } from "effect";\nexport const chunk = Array;\n', path: "src/renamed.ts" },
	{ content: 'import { String } from "effect/String";\nexport const text = String;\n', path: "src/subpath.ts" },
];

biomeStory.it(
	"quality accepts Array, Boolean, Number and String imported from effect under their own names",
	[presetInstalled(), repositoryHas(EFFECT_MODULES)],
	function* ({ checks, reported }) {
		yield* checks();

		yield* assertThat(yield* reported(SHADOWED), (actual) => actual.toEqual([]));
	},
);

biomeStory.it(
	"quality accepts every root module of the installed effect imported under its own name",
	[presetInstalled(), repositoryHas(effectRootImports("src/effect.ts"))],
	function* ({ checks, reported }) {
		yield* checks();

		yield* assertThat(yield* reported(SHADOWED), (actual) => actual.toEqual([]));
	},
);

biomeStory.it(
	"quality reports a global's name taken from another module, an effect subpath, another effect export, effect itself or a local declaration",
	[presetInstalled(), repositoryHas(...SHADOWING)],
	function* ({ checks, reported }) {
		yield* checks();

		yield* assertThat(yield* reported(SHADOWED), (actual) => actual.toEqual(SHADOWING.map(({ path }) => `${path}:1`)));
	},
);
