import { useAtomValue } from "@effect/atom-react";
import * as Atom from "effect/reactivity/Atom";
import type { deployUpdate } from "#client/deployUpdate.ts";

const NO_UPDATE = Atom.make({ available: false, version: "" });

function word({ available, version }: { readonly available: boolean; readonly version: string | undefined }) {
	return available ? `The ${version} version is here. Reload to use it.` : "";
}

export function NewVersion({ update }: { readonly update: ReturnType<typeof deployUpdate> | undefined }) {
	return <output aria-label="New version">{word(useAtomValue(update?.state ?? NO_UPDATE))}</output>;
}
