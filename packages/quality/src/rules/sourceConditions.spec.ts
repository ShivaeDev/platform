import { manifestsSourceFirst } from "#rules/manifestsSourceFirst.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const MANIFESTS = {
	"packages/built/package.json": `{
	"name": "built",
	"exports": {
		"./*.ts": { "types": "./dist/*.d.ts", "default": "./dist/*.js" }
	}
}`,
	"packages/first/package.json": `{
	"name": "first",
	"exports": {
		"./*.ts": { "@shivaedev/source": "./src/*.ts", "types": "./dist/*.d.ts", "default": "./dist/*.js" }
	},
	"imports": {
		"#*.ts": { "source": "./src/*.ts", "types": "./dist/*.d.ts", "default": "./dist/*.js" }
	}
}`,
	"packages/late/package.json": `{
	"name": "late",
	"exports": {
		"./*.ts": { // reported: Lists the "@shivaedev/source" condition after "types" in exports. TypeScript takes the first condition that matches, so once built output exists it reads that instead of the sources the "@shivaedev/source" condition names. Move "@shivaedev/source" to the top of this condition block.
			"types": "./dist/*.d.ts",
			"@shivaedev/source": "./src/*.ts",
			"default": "./dist/*.js"
		},
		"./fallback.ts": [
			"./dist/fallback.js",
			{ "types": "./dist/fallback.d.ts", "source": "./src/fallback.ts" } // reported: Lists the "source" condition after "types" in exports.
		]
	},
	"imports": {
		"#*.ts": {
			"node": { "default": "./dist/*.js", "source": "./src/*.ts" } // reported: Lists the "source" condition after "default" in imports.
		}
	}
}`,
};

ruleStory.it(
	"a condition block that names the sources lists them first, however deep it is nested",
	[repositoryShows(MANIFESTS)],
	function* ({ check, marked }) {
		yield* check(manifestsSourceFirst);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(MANIFESTS));
	},
);
