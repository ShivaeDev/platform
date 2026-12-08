import type * as Atom from "effect/reactivity/Atom";
import { useState } from "react";
import { useClock } from "#client/adapters/useClock.ts";

export interface Controls {
	readonly runtime?: Atom.AtomRuntime<never> | undefined;
}

export function View({ runtime }: Controls) {
	const now = useClock(runtime);
	const [initialTime] = useState(now);
	const [stamp, setStamp] = useState("");
	return (
		<section>
			<output data-time>{initialTime}</output>
			<output data-stamp>{stamp}</output>
			<button onClick={() => setStamp(String(now()))} type="button">
				Stamp
			</button>
		</section>
	);
}
