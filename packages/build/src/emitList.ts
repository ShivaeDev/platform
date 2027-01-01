import { Codegen } from "effect";
import { generatedFile } from "#generatedFile.ts";
import { headerFor } from "#listHeader.ts";

export interface PlannedList {
	// What the list holds, for its first line.
	readonly holds: string;
	readonly items: readonly Codegen.Import[];
	readonly modules: readonly Codegen.Import[];
	readonly name: string;
}

export function emitList({ holds, items, modules, name }: PlannedList): string {
	return generatedFile(headerFor(holds), [...items, ...modules], (file) => {
		const list = file.declare(name, { exact: true });
		const entries = [
			...items.map((item) => Codegen.code`\t${file.addImport(item)},\n`),
			...modules.map((module) => Codegen.code`\t{ module: ${file.addImport(module)} },\n`),
		];
		const listed = entries.length === 0 ? "[]" : Codegen.code`[\n${entries}]`;
		file.define(list, [Codegen.code`export const ${list} = ${listed} as const;`]);
	});
}
