import type { NativeApp, PartName } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";

export function partsNamed(names: readonly PartName[]): NonNullable<NativeApp["parts"]> {
	return Object.fromEntries(names.map((name) => [name, notes.parts[name]]));
}
