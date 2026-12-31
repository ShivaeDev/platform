import type { Diagnostic } from "typescript/sync";
import { flattenDiagnosticMessage } from "typescript/sync";
import type { ModuleProgram } from "#compiler/moduleProgram.ts";

const SHOWN_LINES = 3;

// TypeScript explains one mistake in up to thirty nested lines, and the first ones say what is wrong.
function textOf(diagnostic: Diagnostic) {
	return flattenDiagnosticMessage(diagnostic, "\n").split("\n").slice(0, SHOWN_LINES).join("\n");
}

// The type check of a whole project buries the mistake under every file that misses the generated one. The files behind a module never import
// that file, so what the compiler says about them is the mistake itself.
export function compileErrors({ files, program }: ModuleProgram, reached: readonly string[]): readonly string[] {
	return program
		.getSemanticDiagnostics(reached.filter((file) => files.has(file)))
		.map((diagnostic) => `${diagnostic.fileName}:${(diagnostic.startPosition?.line ?? 0) + 1}: error TS${diagnostic.code}: ${textOf(diagnostic)}`);
}
