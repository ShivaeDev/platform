import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { pathToFileURL } from "node:url";
import type { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";

function commonConfig(root: string) {
	return `${root}vitest.config.ts`;
}

export function usesCommonConfig(root: string, configFile: string) {
	return readFileSync(configFile, "utf8") === readFileSync(commonConfig(root), "utf8");
}

export async function namedProjects(configFile: string) {
	const { default: config }: { default: { test?: ReturnType<typeof testProjects> } } = await import(pathToFileURL(configFile).href);
	return (config.test?.projects ?? []).map((project) => {
		if (typeof project !== "object" || project === null || !("test" in project) || typeof project.test?.name !== "string") {
			throw new Error(`${configFile}: expected named inline test projects`);
		}
		return { ...project, extends: configFile, test: { ...project.test, name: project.test.name } };
	});
}

// Vitest transforms a module once per project and hands a worker with its loaded modules only to a file of the same project, so packages whose config says the same share their projects.
export async function sharedProjects(root: string, directories: readonly string[]) {
	return (await namedProjects(commonConfig(root))).map((project) => ({
		...project,
		root,
		test: {
			...project.test,
			include: directories.flatMap((directory) => (project.test.include ?? []).map((glob) => `${relative(root, directory)}/${glob}`)),
			name: `shared:${project.test.name}`,
		},
	}));
}
