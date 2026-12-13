import { Effect } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import type { NativeApp } from "#NativeApp.ts";

type Association = NonNullable<NativeApp["association"]>;

function assetLinks(id: string, { links, playCertificates }: Association) {
	// A statement without a certificate names no app, so before the first Play upload the list is empty.
	return playCertificates.length === 0
		? []
		: [
				{
					relation: ["delegate_permission/common.get_login_creds", ...(links === undefined ? [] : ["delegate_permission/common.handle_all_urls"])],
					target: { namespace: "android_app", "package_name": id, "sha256_cert_fingerprints": playCertificates },
				},
			];
}

function appleAssociation(id: string, { appleTeam, links }: Association) {
	const app = `${appleTeam}.${id}`;
	return {
		...(links === undefined ? {} : { applinks: { details: [{ "appIDs": [app], components: links.map((link) => ({ "/": link })) }] } }),
		webcredentials: { apps: [app] },
	};
}

export function nativeAssociation({ association, id }: NativeApp) {
	return HttpRouter.use((router) =>
		association === undefined
			? Effect.void
			: Effect.all([
					router.add("GET", "/.well-known/assetlinks.json", HttpServerResponse.json(assetLinks(id, association))),
					router.add("GET", "/.well-known/apple-app-site-association", HttpServerResponse.json(appleAssociation(id, association))),
				]),
	);
}
