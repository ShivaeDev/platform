import type * as Atom from "effect/reactivity/Atom";
import { useState } from "react";
import { useDebouncedValue } from "@shivaedev/react/client/useDebouncedValue.ts";

export function TimerSearch({ runtime }: { readonly runtime: Atom.AtomRuntime<never> }) {
	const [input, setInput] = useState("");
	const search = useDebouncedValue(input, 300, runtime);
	return (
		<main>
			<input aria-label="Food search" onChange={(event) => setInput(event.target.value)} value={input} />
			<output>{search === "" ? "All foods" : `Results for ${search}`}</output>
		</main>
	);
}
