import { useCallback, useInsertionEffect, useRef } from "react";

// An answer acts on the screen as it is when it comes: it calls what the latest committed render gave, and nothing once the screen is gone.
export function useWhileShown<TArguments extends readonly unknown[]>(
	callback: ((...given: TArguments) => void) | undefined,
): (...given: TArguments) => void {
	const latestRef = useRef(callback);
	const shownRef = useRef(false);
	useInsertionEffect(() => {
		latestRef.current = callback;
	}, [callback]);
	useInsertionEffect(() => {
		shownRef.current = true;
		return () => {
			shownRef.current = false;
		};
	}, []);
	return useCallback((...given) => {
		if (shownRef.current) {
			latestRef.current?.(...given);
		}
	}, []);
}
