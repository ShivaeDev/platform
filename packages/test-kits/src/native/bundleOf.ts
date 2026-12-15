import type { Held, UpdaterState } from "#native/UpdaterState.ts";

export const BUILTIN = "builtin";

export function bundleOf({ held, installed }: UpdaterState, id: string): Held {
	const bundle = held.get(id);
	const { name, version } = installed;
	return bundle ?? { checksum: "", downloaded: "", id: BUILTIN, name, runs: version, status: "success", version };
}
