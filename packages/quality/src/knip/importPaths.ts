import { exportTargets } from "#imports/packageExports.ts";

export function importPaths(imports: Readonly<Record<string, unknown>>) {
	return Object.fromEntries(
		Object.entries(imports).flatMap(([name, target]) => {
			let selected = target;
			if (typeof target === "object" && target !== null) {
				if ("@shivaedev/source" in target) {
					selected = target["@shivaedev/source"];
				} else if ("source" in target) {
					selected = target.source;
				}
			}
			const paths = exportTargets(selected).filter((path) => path.startsWith("./"));
			return paths.length === 0 ? [] : [[name, paths]];
		}),
	);
}
