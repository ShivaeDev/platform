export type PictureComponent = (props: Readonly<Record<string, unknown>>) => PictureElement | null;

export interface PictureElement {
	readonly key: null;
	readonly props: Readonly<Record<string, unknown>>;
	readonly type: PictureComponent | string;
}

interface PictureWords {
	readonly description: string | undefined;
	readonly mark: string | undefined;
	readonly name: string;
	readonly title: string;
}

function box(style: Readonly<Record<string, unknown>>, ...children: readonly unknown[]): PictureElement {
	return { key: null, props: { children, style: { display: "flex", ...style } }, type: "div" };
}

function text(style: Readonly<Record<string, unknown>>, words: string): PictureElement {
	return { key: null, props: { children: words, style: { display: "block", overflow: "hidden", ...style } }, type: "div" };
}

// The names are the framework's own colors, which every app's stylesheet gives.
export function defaultPicture({ description, mark, name, title }: PictureWords): PictureElement {
	const muted = "var(--muted-foreground, #6b7280)";
	const icon = mark === undefined ? [] : [{ key: null, props: { height: 72, src: mark, width: 72 }, type: "img" }];
	const size = title.length > 60 ? 64 : 84;
	return box(
		{ background: "var(--background, #fff)", color: "var(--foreground, #111)", flexDirection: "column", height: "100%", padding: 72, width: "100%" },
		box({ alignItems: "center", fontSize: 36, fontWeight: 700, gap: 24 }, ...icon, name),
		box(
			{ flexDirection: "column", flexGrow: 1, gap: 28, justifyContent: "flex-end" },
			text({ fontSize: size, fontWeight: 700, letterSpacing: "-0.03em", lineClamp: 4, lineHeight: 1.2 }, title),
			...(description === undefined ? [] : [text({ color: muted, fontSize: 32, lineClamp: 2, lineHeight: 1.4 }, description)]),
		),
		box({ background: "var(--primary, #111)", bottom: 0, height: 12, left: 0, position: "absolute", right: 0 }),
	);
}
