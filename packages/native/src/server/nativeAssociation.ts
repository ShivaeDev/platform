import { Effect } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import type { NativeApp } from "#NativeApp.ts";

const SHARES_LOGINS = "delegate_permission/common.get_login_creds";

type Association = NonNullable<NativeApp["association"]>;

// The installed app includes this file as its own statements, so the site names itself for the app to share logins with it too.
function assetLinks({ id, origin }: NativeApp, { links, playCertificates }: Association) {
	return [
		{ relation: [SHARES_LOGINS], target: { namespace: "web", site: origin } },
		// Before the first Play upload there is no certificate to recognise the app by.
		...(playCertificates.length === 0
			? []
			: [
					{
						relation: [SHARES_LOGINS, ...(links === undefined ? [] : ["delegate_permission/common.handle_all_urls"])],
						target: { namespace: "android_app", "package_name": id, "sha256_cert_fingerprints": playCertificates },
					},
				]),
	];
}

function appleAssociation({ id }: NativeApp, { appleTeam, links }: Association) {
	const app = `${appleTeam}.${id}`;
	return {
		...(links === undefined ? {} : { applinks: { details: [{ "appIDs": [app], components: links.map((link) => ({ "/": link })) }] } }),
		webcredentials: { apps: [app] },
	};
}

export function nativeAssociation(app: NativeApp) {
	const { association } = app;
	return HttpRouter.use((router) =>
		association === undefined
			? Effect.void
			: Effect.all([
					router.add("GET", "/.well-known/assetlinks.json", HttpServerResponse.json(assetLinks(app, association))),
					router.add("GET", "/.well-known/apple-app-site-association", HttpServerResponse.json(appleAssociation(app, association))),
				]),
	);
}
