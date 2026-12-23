import { useCallback, useInsertionEffect, useRef } from "react";
import { useLatestCallback } from "#useLatestCallback.ts";

// An answer acts on the screen as it is when it comes: it calls what the latest committed render gave, and nothing once the screen is gone.
export function useWhileShown<TArguments extends readonly unknown[]>(
	callback: ((...given: TArguments) => void) | undefined,
): (...given: TArguments) => void {
	const latest = useLatestCallback(() => callback);
	const shownRef = useRef(false);
	useInsertionEffect(() => {
		shownRef.current = true;
		return () => {
			shownRef.current = false;
		};
	}, []);
	return useCallback(
		(...given) => {
			if (shownRef.current) {
				latest()?.(...given);
			}
		},
		[latest],
	);
}
