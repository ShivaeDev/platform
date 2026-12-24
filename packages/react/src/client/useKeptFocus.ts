import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useCallback, useEffect, useRef } from "react";

// A browser takes the focus from a button that is disabled while its work runs, and the next Tab then starts at the top of the page. The answer
// gives the focus back, or puts it into the first field that a refusal is about, unless the person has gone on to something else.
export function useKeptFocus<A, E>(result: AsyncResult.AsyncResult<A, E>): () => void {
	const pressedRef = useRef<Element | null>(null);
	useEffect(() => {
		const pressed = pressedRef.current;
		if (result.waiting || !(pressed instanceof HTMLElement)) {
			return;
		}
		pressedRef.current = null;
		// What lost the focus left it to something around it: the page, or the dialog it stands in.
		if (document.activeElement?.contains(pressed) !== true) {
			return;
		}
		const refused = AsyncResult.isFailure(result) ? pressed.closest("form")?.querySelector<HTMLElement>("[aria-invalid=true]") : undefined;
		if (refused) {
			refused.focus();
		} else {
			pressed.focus({ preventScroll: true });
		}
	}, [result]);
	return useCallback(() => {
		pressedRef.current = document.activeElement;
	}, []);
}
