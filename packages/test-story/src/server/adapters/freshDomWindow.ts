export const DOM_WINDOW = Symbol.for("test-story.dom");

export async function freshDomWindow() {
	const fresh: unknown = Reflect.get(globalThis, DOM_WINDOW);
	if (typeof fresh === "function") {
		await fresh();
	}
}

export function resetReactContexts() {
	const reset: unknown = Reflect.get(globalThis, Symbol.for("test-story.react-contexts"));
	if (typeof reset === "function") {
		reset();
	}
}
