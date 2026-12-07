import * as Effect from "effect/Effect";

// Apps redirect with paths such as Better Auth's `location.href = "/sign-in"`, so a path names a destination on the page's own site.
function destinationOf(prefix: string, page: string): string {
	return URL.canParse(prefix) ? prefix : new URL(prefix, page).href;
}

export interface ScreenHistory {
	readonly location: { readonly href: string };
	readonly subscribe: (listener: () => void) => () => void;
}

export function screenLocations(root: () => HTMLElement, history: ScreenHistory | undefined): readonly string[] {
	const page = root().ownerDocument.location.href;
	return history === undefined ? [page] : [page, new URL(history.location.href, page).href];
}

export function screenNavigation(root: () => HTMLElement, prefix: string, history?: ScreenHistory) {
	return Effect.suspend(() => {
		const location = root().ownerDocument.location;
		const destination = destinationOf(prefix, location.href);
		const original = Object.getOwnPropertyDescriptor(location, "href");
		const descriptor = original ?? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(location), "href");
		let unsubscribe: (() => void) | undefined;
		const wait = Effect.callback<void>((resume) => {
			function changed() {
				if (screenLocations(root, history).some((href) => href.startsWith(destination))) {
					resume(Effect.void);
				}
			}
			// happy-dom's detached window changes location without emitting a navigation event.
			Object.defineProperty(location, "href", {
				configurable: true,
				get: () => descriptor?.get?.call(location),
				set: (value: string) => {
					descriptor?.set?.call(location, value);
					changed();
				},
			});
			unsubscribe = history?.subscribe(changed);
			changed();
		});
		return wait.pipe(
			Effect.ensuring(
				Effect.sync(() => {
					unsubscribe?.();
					if (original) {
						Object.defineProperty(location, "href", original);
					} else {
						Reflect.deleteProperty(location, "href");
					}
				}),
			),
		);
	});
}
