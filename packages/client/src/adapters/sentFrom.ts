import { type Context, Effect } from "effect";

// Try again and Undo run from the corner of the page, where the services around the component that sent are not.
export function sentFrom<A, E>(around: Context.Context<never>, effect: Effect.Effect<A, E>) {
	return Effect.provideContext(Effect.scoped(effect), around);
}
