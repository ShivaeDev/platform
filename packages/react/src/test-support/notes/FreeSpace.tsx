import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";

const estimate = Atom.make(Effect.promise(() => navigator.storage.estimate()));

function Estimate() {
	return (
		<section aria-label="Free space">
			<QueryView content={({ quota }) => `${quota} bytes free`} query={useQuery(estimate)} />
		</section>
	);
}

// Only some browsers know how much space is left.
export function FreeSpace() {
	if (navigator.storage === undefined) {
		return null;
	}
	return <Estimate />;
}
