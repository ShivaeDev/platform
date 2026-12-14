import { CAPACITOR } from "#manifests/nativeOnlyPlugins.ts";

// Knip counts every installed Capacitor plugin as used once the Android and iOS projects exist, so the answer would depend on whether they
// have been generated. A package that names what Capacitor needs answers without them.
export function capacitorPlugin(needed: readonly string[]): { readonly capacitor?: false } {
	return needed.includes(CAPACITOR) ? { capacitor: false } : {};
}
