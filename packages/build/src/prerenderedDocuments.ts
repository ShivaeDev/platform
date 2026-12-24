import { Result, Schema } from "effect";
import { prerenderedHead } from "#prerenderedHead.ts";
import { ORIGIN, shareTags } from "#shareTags.ts";

export const RenderedPage = Schema.Struct({
	body: Schema.optional(Schema.String),
	head: Schema.String,
	kind: Schema.Literals(["invitation", "marketing", "signedOut"]),
	path: Schema.String,
	share: Schema.optional(
		Schema.Struct({
			description: Schema.optional(Schema.String),
			picture: Schema.optional(Schema.Unknown),
			title: Schema.optional(Schema.String),
		}),
	),
});
export type RenderedPage = typeof RenderedPage.Type;

export interface PrerenderedDocument {
	readonly file: string;
	readonly html: string;
	readonly path: string;
	readonly visitors: boolean;
}

export interface PagePicture {
	readonly alt: string;
	readonly file: string;
}

export const PRERENDERED_FOLDER = "prerendered";
export const MANIFEST_FILE = "manifest.json";
export const PATHS_FILE = "prerendered.json";

const ROOT_OPENING = /<div\b[^>]*\bid=(?<quote>["'])root\k<quote>[^>]*>/iu;
const HEAD_END = /<\/head>/iu;
const DIV_TAG = /<(?<closing>\/?)div\b[^>]*>/giu;

export function fileOf(path: string): string {
	return path === "/" ? "index.html" : `${path.slice(1)}.html`;
}

// The root element's own closing tag is the first </div> that closes as many divs as opened after it.
function rootContentEnd(html: string, start: number): number | undefined {
	let depth = 1;
	DIV_TAG.lastIndex = start;
	for (let tag = DIV_TAG.exec(html); tag !== null; tag = DIV_TAG.exec(html)) {
		depth += tag.groups?.closing === "/" ? -1 : 1;
		if (depth === 0) {
			return tag.index;
		}
	}
	return undefined;
}

// The built index.html already names the hashed script and stylesheet, so each page is that document with its markup in the root element. An invitation that opens without a session has none, because the app itself starts there.
export function prerenderedDocument(template: string, page: RenderedPage, picture?: PagePicture): Result.Result<PrerenderedDocument, string> {
	const opening = ROOT_OPENING.exec(template);
	if (opening === null) {
		return Result.fail('index.html has no <div id="root">; the prerendered pages put their markup in the element the browser hydrates');
	}
	const start = opening.index + opening[0].length;
	const end = rootContentEnd(template, start);
	if (end === undefined) {
		return Result.fail('index.html never closes its <div id="root">');
	}
	const headEnd = HEAD_END.exec(template);
	if (headEnd === null || headEnd.index > opening.index) {
		return Result.fail("index.html has no </head> before its root element; the prerendered pages put their title and meta tags there");
	}
	const head = prerenderedHead(template.slice(0, headEnd.index), page.head);
	const tags = shareTags(page, picture === undefined ? undefined : { ...picture, address: `/${PRERENDERED_FOLDER}/${picture.file}` });
	const root =
		page.body === undefined ? template.slice(opening.index) : `${opening[0].replace(/>$/u, " data-prerendered>")}${page.body}${template.slice(end)}`;
	const html = `${head.templateHead}${head.pageHead}${tags}${template.slice(headEnd.index, opening.index)}${root}`;
	return Result.succeed({ file: fileOf(page.path), html, path: page.path, visitors: page.kind !== "marketing" || page.path === "/" });
}

export function manifestOf(documents: readonly Pick<PrerenderedDocument, "file" | "path" | "visitors">[]): string {
	return `${JSON.stringify({ origin: ORIGIN, pages: documents.map(({ file, path, visitors }) => ({ file, path, visitors })) }, undefined, "\t")}\n`;
}

export function pathsOf(documents: readonly PrerenderedDocument[]): string {
	return `${JSON.stringify({ paths: documents.map(({ path }) => path) }, undefined, "\t")}\n`;
}
