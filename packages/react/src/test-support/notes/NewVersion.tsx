import { useAtomValue } from "@effect/atom-react";
import type { deployUpdate } from "#client/deployUpdate.ts";

export function NewVersion({ update }: { readonly update: ReturnType<typeof deployUpdate> }) {
	const { available, version } = useAtomValue(update.state);
	return <output aria-label="New version">{available ? `The ${version} version is here. Reload to use it.` : ""}</output>;
}
