type Imports = ReadonlyMap<string, readonly string[]>;

function byPath(left: string, right: string): number {
	return left.localeCompare(right);
}

// Drops every module that leads into no loop, which in most repositories is all of them.
function leadingIntoLoops(imports: Imports): Imports {
	const left = new Map(imports);
	let size = 0;
	while (size !== left.size) {
		size = left.size;
		for (const [module, imported] of left) {
			if (!imported.some((target) => left.has(target))) {
				left.delete(module);
			}
		}
	}
	return left;
}

function reachedFrom(module: string, imports: Imports): ReadonlySet<string> {
	const reached = new Set(imports.get(module));
	for (const next of reached) {
		for (const target of imports.get(next) ?? []) {
			reached.add(target);
		}
	}
	return reached;
}

// The groups of modules that reach one another, each sorted by path.
export function importLoops(imports: Imports): readonly (readonly string[])[] {
	const candidates = leadingIntoLoops(imports);
	const grouped = new Set<string>();
	return [...candidates.keys()].sort(byPath).flatMap((module) => {
		const reached = reachedFrom(module, candidates);
		if (grouped.has(module) || !reached.has(module)) {
			return [];
		}
		const group = [...reached].filter((other) => reachedFrom(other, candidates).has(module)).sort(byPath);
		for (const member of group) {
			grouped.add(member);
		}
		return [group];
	});
}
