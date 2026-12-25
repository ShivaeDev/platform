import { Profiler, useId } from "react";
import { useNow } from "#client/useNow.ts";
import type { AppParts } from "#test/notes/appParts.ts";

export function Today({ shown }: Pick<AppParts, "shown">) {
	return (
		<main>
			<h1>Today</h1>
			<Profiler id={useId()} onRender={() => shown.set("today", [...(shown.get("today") ?? []), "drawn"])}>
				<Day />
			</Profiler>
		</main>
	);
}

function Day() {
	return <output aria-label="Day">{useNow((now) => new Date(now).toISOString().slice(0, 10))}</output>;
}
