// A form says that it saves in the one place it speaks from.
export function formAtWork(container: HTMLElement): Element | undefined {
	return [...container.querySelectorAll("[role=status]")].find(({ textContent }) => textContent === "One moment…");
}
