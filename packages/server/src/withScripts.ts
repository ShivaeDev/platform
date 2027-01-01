// The code of the app itself comes first: nothing runs before it is there, and it then runs while the page's own files still arrive.
export function withScripts(html: string, scripts: readonly string[]): string {
	return html.replace(
		/<\/head>/iu,
		(end) => `${scripts.map((file) => `<link rel="modulepreload" fetchpriority="low" crossorigin href="${file}">`).join("")}${end}`,
	);
}
