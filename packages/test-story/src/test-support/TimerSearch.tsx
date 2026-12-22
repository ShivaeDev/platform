import { useState } from "react";
import { useDebouncedValue } from "@shivaedev/react/client/useDebouncedValue.ts";

export function TimerSearch() {
	const [input, setInput] = useState("");
	const search = useDebouncedValue(input, 300);
	const results = search === "" ? "All foods" : `Results for ${search}`;
	return (
		<main>
			<input aria-label="Food search" onChange={(event) => setInput(event.target.value)} value={input} />
			<output>{results}</output>
		</main>
	);
}
