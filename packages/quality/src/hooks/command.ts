import { isAbsolute, relative, sep } from "node:path";

export interface Launch {
	readonly options: readonly string[];
	readonly script: string;
}

// A quality run from a file in the repository, such as its own source, is run the same way by Git; an installed one through its bin.
export function qualityCommand(root: string, launch: Launch): readonly [...runner: string[], launcher: string] {
	const script = relative(root, launch.script);
	const installed = script.startsWith("..") || isAbsolute(script) || script.split(sep).includes("node_modules");
	return installed ? ["node_modules/.bin/quality"] : ["node", ...launch.options, script];
}
