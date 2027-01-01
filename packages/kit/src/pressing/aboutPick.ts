import { idsIn } from "#naming/idsOf.ts";
import type { Picking } from "#pressing/Pressing.ts";

// The ids that a pick would send whatever somebody picks. They say whose choice it is, also before the first pick, and what is picked is often
// an id itself.
export function aboutPick<M, V, A, R>({ onPick, runs }: Picking<M, V, A, R>, values: readonly V[]) {
	const [one = [], other = one] = values.slice(0, 2).map((value) => idsIn(runs === undefined ? onPick(value) : runs(value).args));
	return one
		.filter((id, at) => id === other[at])
		.map((id) => ` ${id}`)
		.join("");
}
