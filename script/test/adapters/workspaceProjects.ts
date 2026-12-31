import { relative } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { mergeConfig, type TestProjectInlineConfiguration, type TestUserConfig, type ViteUserConfig } from "vitest/config";

export const SHARED = "shared";

interface TestFolder {
	readonly configFile?: string;
	readonly directory: string;
	readonly name: string;
}

interface PackageProject {
	readonly directory: string;
	readonly include: readonly string[];
	readonly packageName: string;
	readonly project: string;
	readonly settings: TestProjectInlineConfiguration;
}

async function packageProjects(commonConfig: string, { configFile = commonConfig, directory, name }: TestFolder): Promise<readonly PackageProject[]> {
	const { default: config }: { default: Omit<ViteUserConfig, "test"> & { test?: TestUserConfig } } = await import(pathToFileURL(configFile).href);
	// A package's global setup writes its generated files. The install or script/test.ts has written those of all packages before.
	const { globalSetup: _written, project: _selected, projects = [], ...test } = config.test ?? {};
	const { environments: _ofTheGlobalSetup, ...settings } = config;
	return projects.map((project) => {
		if (typeof project !== "object" || !("test" in project) || typeof project.test?.name !== "string") {
			throw new Error(`${configFile}: expected named inline test projects`);
		}
		const { extends: _always, test: own, ...rest } = project;
		const { include = [], name: ownName, ...ownTest } = own ?? {};
		return {
			directory,
			include,
			packageName: name,
			project: String(ownName),
			settings: mergeConfig({ ...settings, test }, { ...rest, test: ownTest }),
		};
	});
}

// A shard takes 3 to 5 seconds to start each project that it has a file of: Vitest transforms a module once per project and hands a worker with its
// loaded modules only to a file of the same project. So packages whose projects say the same share them.
export async function workspaceProjects(root: string, commonConfig: string, folders: readonly TestFolder[]) {
	const groups: [PackageProject, ...PackageProject[]][] = [];
	for (const next of (await Promise.all(folders.map((folder) => packageProjects(commonConfig, folder)))).flat()) {
		const same = groups.find(([first]) => first.project === next.project && isDeepStrictEqual(first.settings, next.settings));
		if (same === undefined) {
			groups.push([next]);
		} else {
			same.push(next);
		}
	}
	return groups.map((group): TestProjectInlineConfiguration => {
		const [{ packageName, project, settings }] = group;
		const packages = packageName === SHARED ? SHARED : group.map((member) => member.packageName).join("+");
		return {
			...settings,
			root,
			test: {
				...settings.test,
				include: group.flatMap(({ directory, include }) => include.map((glob) => `${relative(root, directory)}/${glob}`)),
				name: `${packages}:${project}`,
			},
		};
	});
}
