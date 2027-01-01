// A form of Effect UI says that it saves in the one place it speaks from, and React's app in its own.
export function formAtWork(container: HTMLElement): Element | undefined {
	return [...container.querySelectorAll("[role=status]")].find(({ textContent }) => textContent === "One moment…");
}
