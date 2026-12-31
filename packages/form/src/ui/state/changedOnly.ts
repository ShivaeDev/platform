import { Equal, Struct } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import type { planOf } from "#ui/schema/planOf.ts";

// A field that a command may leave out and may also get as `null` has three answers. `null` empties it, so leaving it out can only mean that
// it stays as it is, which is the answer of whoever did not touch it.
export function changedOnly(plan: ReturnType<typeof planOf>, input: Values, untouched: Values): Values {
	const same = plan.filter(([field, { nullable, optional }]) => nullable && optional && Equal.equals(input[field], untouched[field]));
	return Struct.omit(
		input,
		same.map(([field]) => field),
	);
}
