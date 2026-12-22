import { type ImportBinding, NAMESPACE } from "#ts7/rules/stories/importBindings.ts";

export function bindsModule(binding: ImportBinding | undefined, name: string, modules: readonly string[]): boolean {
	return (
		binding !== undefined
		&& (binding.imported === NAMESPACE
			? modules.some((module) => binding.module === `${module}/${name}`)
			: binding.imported === name && modules.includes(binding.module))
	);
}
