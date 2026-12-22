import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const UNLISTED = "Missing package dependency. Declare it in the importing package's manifest:";

const HOST_PLUGIN = repositoryHas(
	{ content: '{"name":"host-plugin","type":"module","exports":"./src/plugin.js"}', path: "package.json" },
	{ content: 'declare module "host-runtime" { export const register: () => void; }', path: "src/host.d.ts" },
	{
		content: 'import {register} from "host-runtime"; import {missing} from "missing-runtime"; export const plugin = [register, missing];',
		path: "src/plugin.js",
	},
);

ruleStory.it(
	"unused-code reports an undeclared runtime as unlisted but accepts a host module that a script declares",
	[HOST_PLUGIN],
	function* ({ check, messages }) {
		yield* check(unusedCode);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual([`${UNLISTED} missing-runtime.`]));
	},
);
