export interface LinkPreview {
	readonly description?: string;
	readonly title: string;
}

function tag(name: string, content: string) {
	const text = content.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
	return `<meta content="${text}" property="og:${name}"/>`;
}

export function previewTags({ description, title }: LinkPreview) {
	return `${tag("title", title)}${description === undefined ? "" : tag("description", description)}`;
}
