export function optionWords(option: HTMLOptionElement): string {
	return option.getAttribute("label") || (option.textContent ?? "").replace(/\s+/gu, " ").trim();
}
