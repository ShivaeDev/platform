const LONGEST = 10;

// They belong to the page and not to one client, as its address does.
let steps: readonly string[] = [];
let page = "/";

// Names a page by its pattern or a command by its name, never what the person typed or opened.
export function recordStep(name: string): void {
	if (steps.at(-1) !== name) {
		steps = [...steps, name].slice(-LONGEST);
	}
}

export function recordPage(pattern: string): void {
	page = pattern;
	recordStep(pattern);
}

export function lastPage(): string {
	return page;
}

export function forgetSteps(): void {
	steps = [];
}

export function lastSteps(): readonly string[] {
	return steps;
}
