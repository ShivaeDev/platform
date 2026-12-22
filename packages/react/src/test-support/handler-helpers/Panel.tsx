import type * as Atom from "effect/reactivity/Atom";
import { Digest } from "#test/handler-helpers/Digest.tsx";
import { View } from "#test/handler-helpers/View.tsx";

export function Panel({ browser, runtime }: { readonly browser: boolean; readonly runtime: Atom.AtomRuntime<never> }) {
	if (!browser) {
		return <View runtime={runtime} />;
	}
	return (
		<>
			<View runtime={undefined} />
			<Digest />
		</>
	);
}
