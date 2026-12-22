import { join } from "node:path";
import { Effect } from "effect";
import { runCli } from "#test/cli.ts";
import { cliAnswer } from "#test/cliAnswer.ts";
import type { Engine } from "#test/generate.ts";

export function resourceActions(engine: Engine, story: { readonly tell: (line: string) => void }) {
	function app() {
		return join(engine.root, engine.app);
	}
	function addResourceAt(folder: string, name: string) {
		return Effect.gen(function* () {
			story.tell(`create-app resource ${name}`);
			const result = yield* runCli(engine.root, engine.cli, true, ["resource", name], engine.environment, folder);
			return cliAnswer(result, engine.root, () => "added");
		});
	}
	return {
		addResource: (name: string) => addResourceAt(app(), name),
		addResourceOutsideApp: (name: string) => addResourceAt(engine.root, name),
	};
}
