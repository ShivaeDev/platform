export const DOM_WINDOW = Symbol.for("test-story.dom");

export async function freshDomWindow() {
	const fresh: unknown = Reflect.get(globalThis, DOM_WINDOW);
	if (typeof fresh === "function") {
		await fresh();
	}
}
