import type { NativeApp } from "#NativeApp.ts";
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
	};
	readonly ios?: {
		readonly entitlements?: PlistDict;
		readonly info?: PlistDict;
	};
	readonly plugins?: readonly string[];
}

const BASE: ProjectPart = { plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app"] };

// Gradle fills this in for each build. The debug build has an id of its own, so it and the store's app never compete for a link.
const BUILD_ID = "applicationId";

const APP_SCHEME: ProjectPart = {
	android: { links: [{ data: [{ scheme: `\${${BUILD_ID}}` }], verified: false }] },
	ios: {
		info: { "CFBundleURLTypes": [{ "CFBundleURLName": "$(PRODUCT_BUNDLE_IDENTIFIER)", "CFBundleURLSchemes": ["$(PRODUCT_BUNDLE_IDENTIFIER)"] }] },
	},
};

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
		...(app.appScheme === undefined ? [] : [APP_SCHEME]),
		...(app.association === undefined ? [] : [associationPart(app, app.association)]),
	];
}
