export function feedbackCards(list: string): readonly Readonly<Record<string, string | undefined>>[] {
	return [...document.querySelectorAll(`ul[aria-label="${list}"] > li`)].map((card) => {
		const names = [...card.querySelectorAll("dt")].map(({ textContent }) => textContent);
		const values = [...card.querySelectorAll("dd")].map(({ textContent }) => textContent);
		const [from, text] = [...card.querySelectorAll("p")].map(({ textContent }) => textContent);
		return { from, text, ...Object.fromEntries(names.map((name, index) => [name, values[index]])) };
	});
}
