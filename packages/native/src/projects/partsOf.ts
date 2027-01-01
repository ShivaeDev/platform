import { Struct } from "effect";
import { returnScheme } from "@shivaedev/identity/signInOnPhone.ts";
import { ASKED } from "#asked.ts";
import type { NativeApp } from "#NativeApp.ts";
import { nativeHostname } from "#nativeHostname.ts";
import { nativeScheme } from "#nativeScheme.ts";
import { chosenParts } from "#projects/optionalParts.ts";
import type { LinkData, ProjectPart } from "#projects/Part.ts";
import { widgetsPart } from "#projects/widgetsPart.ts";

const SCHEME = "appScheme";

function schemePart(app: NativeApp): ProjectPart {
	const scheme = nativeScheme(app);
	return {
		android: { links: [{ data: [{ scheme: `\${${SCHEME}}` }], verified: false }], placeholders: { [SCHEME]: scheme } },
		ios: { info: { "CFBundleURLTypes": [{ "CFBundleURLName": "$(PRODUCT_BUNDLE_IDENTIFIER)", "CFBundleURLSchemes": [scheme] }] } },
	};
}

// The provider's answer reaches the app through a link of its own, which an iPhone hands over without being told of it.
function signInPart(app: NativeApp): ProjectPart {
	return { android: { links: [{ data: [{ scheme: returnScheme(`https://${nativeHostname(app)}`) }], verified: false }] } };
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

function iosPart({ entitlements = {}, purposes = {} }: NonNullable<NativeApp["ios"]>): ProjectPart {
	return { ios: { entitlements, info: purposes } };
}

function asksPart(asks: NonNullable<NativeApp["asks"]>): ProjectPart {
	const asked = Struct.keys(asks).map((each) => ({ ...ASKED[each], why: asks[each] ?? "" }));
	return {
		android: { features: asked.flatMap(({ features }) => features), permissions: asked.flatMap(({ permissions }) => permissions) },
		ios: { info: Object.fromEntries(asked.map(({ purpose, why }) => [purpose, why])) },
	};
}

// The host is the one on the developer's computer in a development build, and the declared origin in every other.
export function partsOf(app: NativeApp, host: string = app.origin): readonly ProjectPart[] {
	return [
		signInPart(app),
		...(app.appScheme === undefined ? [] : [schemePart(app)]),
		...(app.association === undefined ? [] : [associationPart(app, app.association)]),
		...(app.asks === undefined ? [] : [asksPart(app.asks)]),
		...(app.ios === undefined ? [] : [iosPart(app.ios)]),
		...(app.ios?.widgets === undefined ? [] : [widgetsPart(app.id, app.ios.widgets)]),
		...chosenParts(app, host),
	];
}
