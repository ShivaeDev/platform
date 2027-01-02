// What an alert says, with the button that `kit` draws beside it.
export function saidIn(alert: Element) {
	const buttons = alert.closest(".kit-state")?.querySelectorAll("button") ?? [];
	return [alert, ...buttons].map(({ textContent }) => textContent).join(" ");
}
