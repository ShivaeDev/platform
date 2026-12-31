import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { trusted } from "#adapters/trusted.ts";
import { Holder } from "#holding/Holder.ts";
import { idsOf } from "#naming/idsOf.ts";
import { nameOf } from "#naming/nameOf.ts";
import type { Picking } from "#pressing/Pressing.ts";
import { pressOf } from "#pressing/pressOf.ts";
import type { Settled } from "#pressing/Settled.ts";

interface Picked<M, V> {
	readonly busy: "true" | undefined;
	readonly chosen: V | null;
	readonly onPick: (value: V) => M;
}

// A choice that is saved at once shows what somebody picked, and moves back when the command fails.
export function picked<M, V, A, R, R2>(
	h: Html.H<M>,
	words: string,
	{ onDone, onPick, runs, value }: Picking<M, V, A, R> & { readonly value: V | null },
	draw: (picked: Picked<M, V>) => View.BuilderRef<M, R2>,
): View.BuilderRef<M, Settled<R> | R2> | View.Element<M, Settled<R> | R2> {
	if (runs === undefined) {
		return draw({ busy: undefined, chosen: value, onPick });
	}
	const about = value === null ? "" : idsOf(runs(value).args);
	return Holder<M, Settled<R> | R2>(h, nameOf(h, { about, kind: "change", said: "", words }), {
		control: ({ me, running, tell, wants }) =>
			draw({
				busy: running ? "true" : undefined,
				chosen: wants === undefined ? value : trusted<V>(wants),
				onPick: (to) => tell({ _tag: "Pressed", press: pressOf({ by: h, of: me, onDone, runs: runs(to), wants: to, words }, tell) }),
			}),
		is: value,
	});
}
