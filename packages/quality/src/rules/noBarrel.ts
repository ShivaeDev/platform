import { posix } from "node:path";
import { Effect } from "effect";
import { findingAt } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import { defineRule } from "#rule.ts";
import { secondNames } from "#rules/secondNames.ts";

const BARREL_FILE = /^index\.tsx?$/u;

export const noBarrel = defineRule({
	check: Effect.fn("NoBarrel.check")(function* ({ sources }) {
		const compiler = yield* Compiler;
		const barrels = sources
			.filter(({ path }) => BARREL_FILE.test(posix.basename(path)))
			.map(({ path }) => ({
				file: path,
				message: "index.ts and index.tsx modules are banned. Name the module after its purpose and import it directly.",
			}));
		const named = [...(yield* compiler.sourceTrees(sources))].flatMap(([{ path }, tree]) =>
			secondNames(tree).map(({ modules, node }) =>
				findingAt(
					{ path, tree },
					node,
					`An exported alias, facade or forwarding function gives an import a second name.\nHelp: Import directly from ${modules.map((module) => `"${module}"`).join(", ")} and remove the second name.`,
				),
			),
		);
		return [...barrels, ...named];
	}),
	description:
		"Name modules after their purpose; import values from their defining module instead of exporting aliases, facades or unchanged forwarding calls. Wrappers that supply explicit type arguments keep their own meaning.",
	id: "structure/no-barrel",
});
