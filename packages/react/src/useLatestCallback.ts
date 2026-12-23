import { useCallback, useInsertionEffect, useRef } from "react";

export function useLatestCallback<A>(callback: () => A): () => A {
	const latestRef = useRef(callback);
	useInsertionEffect(() => {
		latestRef.current = callback;
	}, [callback]);
	return useCallback(() => latestRef.current(), []);
}
