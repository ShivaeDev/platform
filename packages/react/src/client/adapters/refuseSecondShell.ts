import type { ClientModule, ModuleParts } from "#client/module.ts";

function named(module: ClientModule): string {
	const contracts = Object.values(module.contracts).map((contract) => contract.declaration.name);
	return contracts.length === 0 ? "a module without contracts" : `the module of ${contracts.join(", ")}`;
}

// The signed-in root route loads one query before any page, so a second module that declares one stops the app where it is built.
export function refuseSecondShell(modules: readonly ClientModule[], parts: readonly ModuleParts[]): void {
	const declaring = modules.filter((_module, index) => parts[index]?.shell !== undefined);
	if (declaring.length > 1) {
		throw new Error(`${declaring.map(named).join(" and ")} each declare the shell's data; an app's shell reads one query.`);
	}
}
