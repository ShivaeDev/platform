// A browser takes the focus from a button once it is disabled.
export function dropsFocus(page: HTMLElement) {
	const watch = new MutationObserver((changes) => {
		for (const { target } of changes) {
			if (target instanceof HTMLButtonElement && target.disabled && target === document.activeElement) {
				target.blur();
			}
		}
	});
	watch.observe(page, { attributeFilter: ["disabled"], subtree: true });
}
