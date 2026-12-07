import type { ScreenHistory } from "#server/screenNavigation.ts";

export interface MemoryHistory extends ScreenHistory {
	readonly listeners: () => number;
	readonly push: (path: string) => void;
}

export function memoryHistory(initial: string): MemoryHistory {
	const listeners = new Set<() => void>();
	let href = initial;
	return {
		listeners: () => listeners.size,
		get location() {
			return { href };
		},
		push: (path) => {
			href = path;
			for (const listener of [...listeners]) {
				listener();
			}
		},
		subscribe: (listener) => {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
}
