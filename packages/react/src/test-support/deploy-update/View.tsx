import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { deployUpdate } from "#client/deployUpdate.ts";
import { useQuery } from "#client/resultState.ts";

type Update = ReturnType<typeof deployUpdate>;
type Read = Atom.Atom<AsyncResult.AsyncResult<string, unknown>>;

function ReloadButton({ update }: { readonly update: Update }) {
	const state = useAtomValue(update.state);
	if (!state.available) {
		return null;
	}
	return (
		<button onClick={update.reload} type="button">
			Reload application
		</button>
	);
}

export function Panel({ update, read }: { readonly update: Update; readonly read: Read }) {
	const state = useAtomValue(update.state);
	const query = useQuery(read);
	return (
		<>
			<p>{Option.getOrUndefined(query.data)}</p>
			<output data-available={state.available}>{state.version ?? "Waiting for host"}</output>
			<ReloadButton update={update} />
		</>
	);
}

export function View({ registry, update, read }: { readonly registry: AtomRegistry.AtomRegistry; readonly update: Update; readonly read: Read }) {
	return (
		<RegistryContext.Provider value={registry}>
			<Panel read={read} update={update} />
		</RegistryContext.Provider>
	);
}
