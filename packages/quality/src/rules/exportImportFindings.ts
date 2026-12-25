import type { Finding } from "#rule.ts";

export function isMap(value: unknown): value is Readonly<Record<string, unknown>> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sourceCondition(value: Readonly<Record<string, unknown>>): string {
	return "@shivaedev/source" in value ? "@shivaedev/source" : "source";
}

// `file` is the path below the source root, such as `server/*.ts`.
export function sourceAndBuild(value: unknown, file: string): boolean {
	if (!isMap(value)) {
		return false;
	}
	const stem = file.slice(0, -".ts".length);
	const conditions = { default: `./dist/${stem}.js`, [sourceCondition(value)]: `./src/${file}`, types: `./dist/${stem}.d.ts` };
	return Object.keys(value).length === 3 && Object.entries(conditions).every(([key, target]) => value[key] === target);
}

export function lateSourceFindings(file: string, entries: Readonly<Record<string, unknown>> = {}): readonly Finding[] {
	return Object.entries(entries).flatMap(([subject, value]) => {
		const source = isMap(value) ? sourceCondition(value) : "";
		const [first] = isMap(value) ? Object.keys(value) : [];
		return isMap(value) && source in value && first !== source
			? [
					{
						file,
						message: `"${subject}" lists the "${source}" condition after "${first}". TypeScript takes the first condition that matches, so once built output exists it reads that instead of the sources. Move "${source}" to the top.`,
						subject,
					},
				]
			: [];
	});
}

function localTestTree(value: unknown): boolean {
	return typeof value === "string" && /^\.\/(?:test|tests|test-support)\/(?:[^*\\]+\/)?\*$/u.test(value) && !value.split("/").includes("..");
}

export function exportImportFindings(file: string, imports: Readonly<Record<string, unknown>> = {}, isPrivate = false): readonly Finding[] {
	return Object.entries(imports).flatMap(([key, value]) => {
		if (key === "#*.ts" && value !== "./src/*.ts" && !sourceAndBuild(value, "*.ts")) {
			return [
				{
					file,
					message:
						'Import "#*.ts" must preserve the path from the source root. Map it to "./src/*.ts", or to source "./src/*.ts", types "./dist/*.d.ts" and default "./dist/*.js". Include subfolders in import specifiers, for example "#server/module.ts".',
					subject: key,
				},
			];
		}
		if (key === "#test/*" && value !== "./src/test-support/*" && !(isPrivate && localTestTree(value))) {
			return [
				{
					file,
					message: isPrivate
						? 'Import "#test/*" must map to "./src/test-support/*" or the package’s own test/, tests/ or test-support/ tree.'
						: 'Import "#test/*" must map to "./src/test-support/*". Keep test helpers under the source root’s test-support folder.',
					subject: key,
				},
			];
		}
		return [];
	});
}
