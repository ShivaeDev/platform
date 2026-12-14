import type { StoreAnswer, StoreRequest } from "#test/release/playAnswers.ts";
import { verifiedToken } from "#test/release/verifiedToken.ts";
import { APPLE_KEY, type World } from "#test/release/World.ts";

function refusal(status: number, detail: string): StoreAnswer {
	return { body: { errors: [{ code: status === 401 ? "NOT_AUTHORIZED" : "FORBIDDEN_ERROR", detail, status: String(status) }] }, status };
}

function signedIn(authorization: string): boolean {
	const token = verifiedToken(authorization.replace("Bearer ", ""), APPLE_KEY.pair.publicKey);
	const { aud, exp, iat, iss } = token?.claims ?? {};
	return (
		token?.header.alg === "ES256"
		&& token.header.kid === APPLE_KEY.id
		&& aud === "appstoreconnect-v1"
		&& iss === APPLE_KEY.issuer
		&& Number(exp) - Number(iat) <= 20 * 60
	);
}

// App Store Connect's API as far as the command uses it. Its filter finds every id that begins with the one asked for.
export function appleAnswer({ apple }: World, { authorization, url }: StoreRequest): StoreAnswer {
	if (!signedIn(authorization)) {
		return refusal(401, "Provide a properly configured and signed bearer token");
	}
	if (url.pathname === "/v1/apps") {
		const filter = url.searchParams.get("filter[bundleId]") ?? "";
		const found = apple.apps.filter(({ bundleId }) => bundleId.startsWith(filter));
		return { body: { data: found.map(({ bundleId }) => ({ attributes: { bundleId }, id: `record-of-${bundleId}` })) }, status: 200 };
	}
	if (apple.access !== "admin") {
		return refusal(403, "The API key in use does not allow this request");
	}
	const app = apple.apps.find(({ bundleId }) => `record-of-${bundleId}` === url.searchParams.get("filter[app]"));
	return { body: { data: (app?.builds ?? []).map((version) => ({ attributes: { version } })) }, status: 200 };
}
