// A browser draws the ring around whatever gets the focus after a field, also for somebody who tapped into that field. Around plain words or a whole
// part of the page it only helps people who go by Tab. This tells whether somebody does: they pressed Tab, and have not pointed at anything since.
export function watchTab(signal: AbortSignal): () => boolean {
	let goesByTab = false;
	function pointed() {
		goesByTab = false;
	}
	function pressed({ key }: KeyboardEvent) {
		goesByTab ||= key === "Tab";
	}
	document.addEventListener("pointerdown", pointed, { capture: true, signal });
	document.addEventListener("keydown", pressed, { capture: true, signal });
	return () => goesByTab;
}
