import type { ModuleProgram } from "#compiler/moduleProgram.ts";

// An installed package's own imports are its business and the generator writes its files from other inputs, so the walk takes the
// files the project imports from a package and stops there, and never enters the generated folder.
export function reachedFiles(files: ModuleProgram["files"], module: string, generated: string): readonly string[] {
	const seen = new Set<string>();
	const pending = [module];
	for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
		if (seen.has(file) || file.startsWith(generated)) {
			continue;
		}
		seen.add(file);
		pending.push(...(files.get(file)?.imports ?? []));
	}
	return [...seen];
}
