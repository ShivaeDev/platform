import type { PrerenderedDocument } from "#prerenderedDocuments.ts";
import { addressOf, ORIGIN } from "#shareTags.ts";

export function searchFiles(paths: readonly string[]): readonly PrerenderedDocument[] {
	const addresses = paths.map((path) => `\t<url><loc>${addressOf(path)}</loc></url>\n`).join("");
	return [
		{
			file: "sitemap.xml",
			path: "/sitemap.xml",
			text: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses}</urlset>\n`,
		},
		{ file: "robots.txt", path: "/robots.txt", text: `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n` },
	];
}
