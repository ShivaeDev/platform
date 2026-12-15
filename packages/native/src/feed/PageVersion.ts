export const PAGE_META = "shivaedev-native-page";

export interface PageVersion {
	readonly builtAt: number;
	readonly page: string;
}

// The updater keeps one text for each page and both systems read it as a version, so what tells pages apart stands in its build metadata.
export function versionText({ builtAt, page }: PageVersion): string {
	return `0.0.0+${builtAt}-${page}`;
}

const VERSION = /^0\.0\.0\+(?<builtAt>\d+)-(?<page>[\da-f]{64})$/u;

// A page that names no version, such as that of a build from before the app had updates, is older than every other.
export function pageVersion(text: string): PageVersion {
	const { builtAt = "0", page = "" } = VERSION.exec(text)?.groups ?? {};
	return { builtAt: Number(builtAt), page };
}
