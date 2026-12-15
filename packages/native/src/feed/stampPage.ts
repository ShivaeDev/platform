import { PAGE_META, type PageVersion, versionText } from "#feed/PageVersion.ts";
import { PAGE_FOLDER } from "#projects/capacitorConfig.ts";

const HEAD = /<head\b[^>]*>/iu;

// The page carries its own version, so the archive's signed hash covers it and a phone never has to believe the label its plugin keeps.
export function stampPage(files: ReadonlyMap<string, Uint8Array>, version: PageVersion): ReadonlyMap<string, Uint8Array> {
	const file = `${PAGE_FOLDER}/index.html`;
	const page = new TextDecoder().decode(files.get(file));
	const meta = `<meta name="${PAGE_META}" content="${versionText(version)}" />`;
	const stamped = HEAD.test(page) ? page.replace(HEAD, (head) => `${head}${meta}`) : `${meta}${page}`;
	return new Map([...files, [file, new TextEncoder().encode(stamped)]]);
}
