import type { Held, UpdaterState } from "#native/UpdaterState.ts";

export const BUILTIN = "builtin";

export function bundleOf({ held, installed }: UpdaterState, id: string): Held {
	const bundle = held.get(id);
	return bundle ?? { checksum: "", downloaded: "", id: BUILTIN, name: installed.name, status: "success", version: installed.version };
}
