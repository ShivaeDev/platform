// A browser sends a form itself and loads the page anew, unless the page prevents it.
export function submitsForms(page: HTMLElement, reload: () => void) {
	page.addEventListener("submit", (event) => {
		if (!event.defaultPrevented) {
			reload();
		}
	});
}
