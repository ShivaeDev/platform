// Nothing in a fold that is closed can take the focus or be read.
export function opensAround(element: Element | null) {
	for (let around = element?.closest("details"); around; around = around.parentElement?.closest("details")) {
		around.open = true;
	}
}
