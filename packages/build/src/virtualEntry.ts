import type { Plugin } from "vite";

// The entry of a bundle the build makes on its own, resolved from the application's root as if the application had written it.
export function virtualEntry(id: string, code: string): Plugin {
	const resolved = `\0${id}`;
	return {
		load: (each) => (each === resolved ? code : undefined),
		name: "shivaedev:build-virtual-entry",
		resolveId: (each) => (each === id ? resolved : undefined),
	};
}
