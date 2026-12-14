const INNERMOST = /(?<name>max|min)\((?<values>[^()]*)\)/u;

function larger(name: string | undefined, values: readonly number[]): number {
	return name === "max" ? Math.max(...values) : Math.min(...values);
}

// The length in pixels that a browser makes of a property of safe-area.css, which the test DOM leaves as it is written.
export function lengthOf(property: string, env: number): string {
	let text = window.getComputedStyle(document.documentElement).getPropertyValue(property).replaceAll("env(safe-area-inset-bottom)", `${env}px`);
	for (let match = INNERMOST.exec(text); match !== null; match = INNERMOST.exec(text)) {
		const { name, values = "" } = match.groups ?? {};
		text = text.replace(match[0], `${larger(name, values.split(",").map(Number.parseFloat))}px`);
	}
	return text;
}
