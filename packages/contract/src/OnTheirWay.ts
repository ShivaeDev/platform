import { Context, type Effect } from "effect";

// What travels apart from the command that names it by its id, such as a photo. Each Effect ends once that has arrived, and run again it tries
// again. `client` gives every person a new one.
export const OnTheirWay = Context.Reference<Map<string, Effect.Effect<void, unknown>>>("@shivaedev/contract/OnTheirWay", {
	defaultValue: () => new Map(),
});
