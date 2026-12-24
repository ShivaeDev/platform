// React attaches to a field without looking at what is in it, and its next render would empty it. Clearing the field through React's own setter and filling it past that setter makes the event count as typing.
export function handOverTyped(): void {
	for (const field of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")) {
		const typed = field.value;
		if (typed === field.defaultValue) {
			continue;
		}
		field.value = field.defaultValue;
		Reflect.set(Object.getPrototypeOf(field), "value", typed, field);
		field.dispatchEvent(new Event("input", { bubbles: true }));
	}
}
