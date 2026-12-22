import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import { scriptOutcome } from "#test/answers.ts";
import { appScript, workspaceConditions } from "#test/environment.ts";

interface Manifest {
	readonly scripts: { typecheck: string };
}

export const typecheckAgainstWorkspace = Effect.fn("CreateAppStory.typecheckAgainstWorkspace")(function* (
	app: string,
	starter: string,
	story: { readonly tell: (line: string) => void },
) {
	story.tell("the app generates its modules' files and runs its typecheck script against workspace packages");
	workspaceConditions(app, starter);
	const manifestPath = join(app, "package.json");
	const manifest: Manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
	const source: Manifest = JSON.parse(readFileSync(new URL("../../../../examples/starter/package.json", import.meta.url), "utf8"));
	manifest.scripts.typecheck = source.scripts.typecheck;
	writeFileSync(manifestPath, `${JSON.stringify(manifest, null, "\t")}\n`);
	// The typecheck script reads the generated files as they are; Quality's lint generates them in the app's own gates.
	const generated = yield* appScript(app, "generate");
	return generated.exitCode === 0 ? scriptOutcome(yield* appScript(app, "typecheck")) : scriptOutcome(generated);
});
