import { RegistryContext } from "@effect/atom-react";
import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type ReactNode, useContext, useLayoutEffect } from "react";
import { NoticeHost } from "#client/notices.ts";
import { useAction } from "#client/resultState.ts";

const save = { run: (_: object) => Effect.void, runtime: Atom.runtime(Layer.empty) };

function Save() {
	const saving = useAction(save, { notices: { onSuccess: () => ({ message: "Saved" }) } });
	return (
		<button onClick={() => saving.dispatch({})} type="button">
			Save
		</button>
	);
}

// Gives the registry up in the same moment the app leaves the page.
function OwnRegistry({ children }: { readonly children: ReactNode }) {
	const registry = useContext(RegistryContext);
	useLayoutEffect(() => () => registry.dispose(), [registry]);
	return children;
}

export function App() {
	return (
		<OwnRegistry>
			<NoticeHost>
				<Save />
			</NoticeHost>
		</OwnRegistry>
	);
}
