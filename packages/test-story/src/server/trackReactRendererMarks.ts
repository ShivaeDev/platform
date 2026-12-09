import type * as React from "react";

// React's development build marks a context with the renderer that last provided it, and a server render never clears its mark, so a later browser render on the same worker reports two concurrent renderers.
export function trackReactRendererMarks(react: typeof React) {
	const createContext = react.createContext;
	const contexts: WeakRef<object>[] = [];
	Object.assign(react, {
		createContext: (...args: Parameters<typeof createContext>) => {
			const context = createContext(...args);
			contexts.push(new WeakRef(context));
			return context;
		},
	});
	return {
		clear() {
			for (const context of contexts) {
				const held = context.deref();
				if (!(held !== undefined)) {
					continue;
				}
				Reflect.set(held, "_currentRenderer", null);
				Reflect.set(held, "_currentRenderer2", null);
			}
		},
		restore() {
			Object.assign(react, { createContext });
		},
	};
}
