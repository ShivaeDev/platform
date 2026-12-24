import type { InstalledPhone } from "#native/installedPhone.ts";

// The phone of a story whose trait installs it, for a verb that needs one.
export function phoneOf({ phone }: { readonly phone?: InstalledPhone | undefined }) {
	if (phone === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return phone;
}
