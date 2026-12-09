import type * as React from "react";

// React's development build marks a context with the renderer that last provided it, and a server render can finish with a provider's value still on the context, so a later browser render on the same worker reports two renderers or reads a value no provider gave it.
export function trackReactContexts(react: typeof React) {
	const createContext = react.createContext;
	const contexts: { readonly context: WeakRef<object>; readonly fallback: unknown }[] = [];
	Object.assign(react, {
		createContext: (...args: Parameters<typeof createContext>) => {
			const context = createContext(...args);
			contexts.push({ context: new WeakRef(context), fallback: args[0] });
			return context;
		},
	});
	return {
		reset() {
			for (const { context, fallback } of contexts) {
				const held = context.deref();
				if (held !== undefined) {
					Object.assign(held, { _currentRenderer: null, _currentRenderer2: null, _currentValue: fallback, _currentValue2: fallback });
				}
			}
		},
		restore() {
			Object.assign(react, { createContext });
		},
	};
}
