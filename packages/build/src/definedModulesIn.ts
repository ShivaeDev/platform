import { isIdentifier, type SourceFile } from "typescript/ast";
import { moduleCalls } from "#moduleCalls.ts";
import type { FileRegistrations } from "#registrations.ts";

export function definedModulesIn(_: string, source: SourceFile): Omit<FileRegistrations, "file"> {
	const registrations = moduleCalls(source).flatMap(({ exported, variable }) =>
		exported && isIdentifier(variable.name) ? [variable.name.text] : [],
	);
	return { refusals: [], registrations };
}
