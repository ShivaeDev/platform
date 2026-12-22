import type { InstallationScope } from "#githubApp.ts";

export interface InstallationKey {
	readonly id: number;
	readonly scope?: InstallationScope;
}

// Clients are cached by structural key, so a scope written in another order or with empty fields must resolve to the same key.
export function installationKey(id: number, scope: InstallationScope | undefined): InstallationKey {
	const permissions =
		scope?.permissions === undefined ? undefined : Object.fromEntries(Object.entries(scope.permissions).sort(([a], [b]) => a.localeCompare(b)));
	const narrowed: InstallationScope = {
		...(permissions === undefined || Object.keys(permissions).length === 0 ? {} : { permissions }),
		...(scope?.repositories === undefined ? {} : { repositories: [...scope.repositories].sort((left, right) => left.localeCompare(right)) }),
	};
	return Object.keys(narrowed).length === 0 ? { id } : { id, scope: narrowed };
}
