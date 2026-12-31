import type { View } from "effect/ui";

// Effect reads every function here as a handler too, so a message can never be one.
function isFunction<M, P>(handler: View.Handler<M, P>): handler is (payload: P) => M | undefined {
	return typeof handler === "function";
}

// The message that a handler of the page has for an event.
export function messageOf<M, P>(handler: View.Handler<M, P> | undefined, payload: P): M | undefined {
	return handler !== undefined && isFunction(handler) ? handler(payload) : handler;
}
