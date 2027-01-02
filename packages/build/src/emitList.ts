import { Codegen } from "effect";
import { generatedFile } from "#generatedFile.ts";
import { headerFor } from "#listHeader.ts";

export interface PlannedList {
	readonly items: readonly Codegen.Import[];
	readonly modules: readonly Codegen.Import[];
}

const HOLDS =
	"the server's module list, every exported registration written `satisfies AppModule` in path order, and every exported `defineModule(...)`";

export function emitList({ items, modules }: PlannedList): string {
	return generatedFile(headerFor(HOLDS), [...items, ...modules], (file) => {
		const list = file.declare("modules", { exact: true });
		const entries = [
			...items.map((item) => Codegen.code`\t${file.addImport(item)},\n`),
			...modules.map((module) => Codegen.code`\t{ module: ${file.addImport(module)} },\n`),
		];
		const listed = entries.length === 0 ? "[]" : Codegen.code`[\n${entries}]`;
		file.define(list, [Codegen.code`export const ${list} = ${listed} as const;`]);
	});
}
