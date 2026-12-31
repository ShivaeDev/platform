export function regionOf(container: HTMLElement, name: string) {
	return [...container.querySelectorAll("section")].find((section) => {
		const heading = section.querySelector(`[id="${section.getAttribute("aria-labelledby")}"]`);
		return (section.getAttribute("aria-label") ?? heading?.textContent) === name;
	});
}
