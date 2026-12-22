const TAILWIND = /@import\s+["']tailwindcss["'][^;]*;/u;
const VALUE = /var\((?<name>--[\w-]+)\)/gu;

// On Tailwind's own line, so that a later line of the application, such as a variant of its own, wins and keeps its number.
export function withFrameworkStyles(css: string, styles: string): string {
	return css.replace(TAILWIND, (line) => `${line} @import "${styles}";`);
}

function valuesIn(css: string): ReadonlySet<string> {
	return new Set(Array.from(css.matchAll(VALUE), ({ groups }) => groups?.name ?? ""));
}

// Tailwind writes a name only where a class uses it, so a color that nothing shows may be missing.
export function uncoloredNames(built: string, styles: string): readonly string[] {
	const used = valuesIn(built);
	return [...valuesIn(styles)].filter((name) => used.has(name) && !new RegExp(`${name}\\s*:`, "u").test(built));
}
