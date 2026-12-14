import { RegistryContext, useAtomSet } from "@effect/atom-react";
import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useBrowserErrors } from "#client/adapters/useBrowserErrors.ts";
import { hostOrigin } from "#client/hostOrigin.ts";

const save = Atom.runtime(Layer.empty).fn<void>()(() => Effect.void.pipe(Effect.withSpan("note saved")));

function Editor() {
	useBrowserErrors();
	const saveNote = useAtomSet(save);
	return (
		<>
			<a href={`${hostOrigin()}/join/alice`}>Invite</a>
			<button onClick={() => saveNote()} type="button">
				Save
			</button>
		</>
	);
}

export function Notes({ registry }: { readonly registry: AtomRegistry.AtomRegistry }) {
	return (
		<RegistryContext.Provider value={registry}>
			<Editor />
		</RegistryContext.Provider>
	);
}
