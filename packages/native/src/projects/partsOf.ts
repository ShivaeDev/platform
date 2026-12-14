import type { NativeApp } from "#NativeApp.ts";
import { nativeScheme } from "#nativeScheme.ts";
import { chosenParts } from "#projects/optionalParts.ts";
import type { LinkData, ProjectPart } from "#projects/Part.ts";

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
		...chosenParts(app),
	];
}
