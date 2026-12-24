import { isFrustrated, type Press, pressesWith } from "#client/frustration.ts";

// These react without changing the page: a field takes the cursor, a canvas draws, a video plays.
const REACTS_UNSEEN = "audio, canvas, iframe, input, label, select, textarea, video, [contenteditable]";

// Calls back when somebody presses the same thing again and again and the page does not change. A disabled button gets no click, but it does
// get `pointerup`.
export function watchPresses(onFrustrated: () => void): () => void {
	let presses: readonly Press[] = [];
	function forget() {
		presses = [];
	}
	function onPress(event: PointerEvent) {
		const pressed = event.target instanceof Element ? event.target : undefined;
		if (pressed === undefined || pressed.closest(REACTS_UNSEEN) !== null || window.getSelection()?.isCollapsed === false) {
			return;
		}
		presses = pressesWith(presses, { at: event.timeStamp, target: pressed.closest("a, button") ?? pressed });
		if (isFrustrated(presses)) {
			forget();
			onFrustrated();
		}
	}
	const changes = new MutationObserver(forget);
	changes.observe(document.documentElement, { attributes: true, characterData: true, childList: true, subtree: true });
	document.addEventListener("pointerup", onPress, { capture: true });
	document.addEventListener("scroll", forget, { capture: true, passive: true });
	window.addEventListener("blur", forget);
	return () => {
		changes.disconnect();
		document.removeEventListener("pointerup", onPress, { capture: true });
		document.removeEventListener("scroll", forget, { capture: true });
		window.removeEventListener("blur", forget);
	};
}
