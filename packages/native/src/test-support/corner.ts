function noticesOf(kind: "failure" | "newVersion") {
	return [...document.querySelectorAll(`.kit-notice[data-type=${kind}]`)].map((notice) => {
		const [words] = [...notice.querySelectorAll("p")].map(({ textContent }) => textContent);
		const button = [...notice.querySelectorAll("button")].find(({ textContent }) => textContent !== "Dismiss");
		return { button: button?.textContent, waits: button?.getAttribute("aria-disabled") === "true", words };
	});
}

// What the corner of the page says: the newer versions it offers, and what did not work there or below the button that was pressed.
export const corner = {
	offers: () => noticesOf("newVersion"),
	problems: () => [
		...[...document.querySelectorAll("main [role=alert]")].map(({ textContent }) => textContent).filter((words) => words !== ""),
		...noticesOf("failure").map(({ words }) => words),
	],
};
