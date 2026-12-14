import type { NativeApp } from "#NativeApp.ts";
import { nativeScheme } from "#nativeScheme.ts";
import type { PlistDict } from "#projects/plist.ts";

export type LinkData = Readonly<Record<string, string>>;

export interface LinkFilter {
	readonly data: readonly LinkData[];
	readonly verified: boolean;
}

// Everything one key of the declaration adds to the projects. A key that is left out adds no part, so it leaves no trace.
export interface ProjectPart {
	readonly android?: {
		readonly links?: readonly LinkFilter[];
		readonly metaData?: Readonly<Record<string, string>>;
		// What Gradle fills into the manifest. In the debug build each ends in .debug, as its id does, so it and the store's app
		// never compete for a link.
		readonly placeholders?: Readonly<Record<string, string>>;
	};
	readonly ios?: {
		readonly entitlements?: PlistDict;
		readonly info?: PlistDict;
	};
	readonly plugins?: readonly string[];
}

const BASE: ProjectPart = { plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app"] };

const SCHEME = "appScheme";

function schemePart(app: NativeApp): ProjectPart {
	const scheme = nativeScheme(app);
	return {
		android: { links: [{ data: [{ scheme: `\${${SCHEME}}` }], verified: false }], placeholders: { [SCHEME]: scheme } },
		ios: { info: { "CFBundleURLTypes": [{ "CFBundleURLName": "$(PRODUCT_BUNDLE_IDENTIFIER)", "CFBundleURLSchemes": [scheme] }] } },
	};
}

function linkPath(link: string): LinkData {
	return link.endsWith("/*") ? { pathPrefix: link.slice(0, -1) } : { path: link };
}

function associationPart({ origin }: NativeApp, { links }: NonNullable<NativeApp["association"]>): ProjectPart {
	const { host, hostname, port } = new URL(origin);
	const site = { host: hostname, scheme: "https", ...(port === "" ? {} : { port }) };
	return {
		android: {
			links: links === undefined ? [] : [{ data: [site, ...links.map(linkPath)], verified: true }],
			metaData: { "asset_statements": JSON.stringify([{ include: `${origin}/.well-known/assetlinks.json` }]) },
		},
		ios: {
			entitlements: {
				"com.apple.developer.associated-domains": [`webcredentials:${host}`, ...(links === undefined ? [] : [`applinks:${host}`])],
			},
		},
	};
}

export function partsOf(app: NativeApp): readonly ProjectPart[] {
	return [
		BASE,
		...(app.appScheme === undefined ? [] : [schemePart(app)]),
		...(app.association === undefined ? [] : [associationPart(app, app.association)]),
	];
}
