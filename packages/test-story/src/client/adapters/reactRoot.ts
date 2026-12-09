import * as Effect from "effect/Effect";
import type { ReactNode } from "react";
import type { RootOptions } from "react-dom/client";
import { actEnvironment } from "#client/adapters/actEnvironment.ts";

type ReactModules = readonly [
	typeof import("@effect/atom-react"),
	typeof import("effect/reactivity/AtomRegistry"),
	typeof import("react-dom/client"),
	typeof import("react"),
];

function importReact(): Promise<ReactModules> {
	return Promise.all([import("@effect/atom-react"), import("effect/reactivity/AtomRegistry"), import("react-dom/client"), import("react")]);
}
let loaded: Promise<ReactModules> | undefined;
// The optional React peers load once, so later renders and act calls add no import round trip.
export const reactModules: Effect.Effect<ReactModules> = Effect.promise(() => {
	loaded ??= importReact();
	return loaded;
});

export const mount = Effect.fnUntraced(function* (options: RootOptions | undefined) {
	const [{ RegistryContext }, registryModule, { createRoot }, react] = yield* reactModules;
	const registry = registryModule.make();
	const container = document.createElement("div");
	document.body.append(container);
	const root = createRoot(container, options);
	const act = actEnvironment(react.act);
	let mounted = true;
	function paint(node: ReactNode, transition: boolean) {
		const element = react.createElement(RegistryContext.Provider, { value: registry }, node);
		if (transition) {
			react.startTransition(() => root.render(element));
		} else {
			root.render(element);
		}
	}
	function release() {
		registry.dispose();
		container.remove();
	}
	return {
		container,
		registry,
		render: (node: ReactNode, settings?: { readonly transition?: boolean }) =>
			Effect.promise(() => act(async () => paint(node, settings?.transition ?? false))),
		unmount: Effect.suspend(() => {
			if (!mounted) {
				return Effect.void;
			}
			mounted = false;
			return Effect.promise(() => act(async () => root.unmount())).pipe(Effect.ensuring(Effect.sync(release)));
		}),
	};
});
