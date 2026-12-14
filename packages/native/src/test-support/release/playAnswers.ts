import { verifiedToken } from "#test/release/verifiedToken.ts";
import type { OpenEdit, PlayApp, World } from "#test/release/World.ts";
import { PLAY_KEY } from "#test/release/World.ts";

export interface StoreAnswer {
	readonly body: unknown;
	readonly status: number;
}

export interface StoreRequest {
	readonly authorization: string;
	readonly body: Uint8Array;
	readonly method: string;
	readonly url: URL;
}

function refusal(status: number, message: string): StoreAnswer {
	return { body: { error: { code: status, message } }, status };
}

const DRAFT_APP = "Only releases with status draft may be created on draft app.";
const IN_REVIEW = "You already have changes in review. Cancel this review or wait for it to complete before you try again.";

const NOT_AUTOMATIC =
	"Changes cannot be sent for review automatically. Please set the query parameter changesNotSentForReview to true. Once committed, the changes in this edit can be sent for review from the Google Play Console UI.";

export function googleLogin({ body }: StoreRequest): StoreAnswer {
	const form = new URLSearchParams(Buffer.from(body).toString("utf8"));
	const token = verifiedToken(form.get("assertion") ?? "", PLAY_KEY.pair.publicKey);
	const { aud, exp, iat, iss, scope } = token?.claims ?? {};
	const valid =
		token?.header.alg === "RS256"
		&& aud === "https://oauth2.googleapis.com/token"
		&& iss === PLAY_KEY.email
		&& scope === "https://www.googleapis.com/auth/androidpublisher"
		&& Number(exp) - Number(iat) <= 3600
		&& form.get("grant_type") === "urn:ietf:params:oauth:grant-type:jwt-bearer";
	return valid
		? { body: { "access_token": PLAY_KEY.token, "expires_in": 3599, "token_type": "Bearer" }, status: 200 }
		: refusal(400, "invalid_grant");
}

function commit(app: PlayApp, edit: OpenEdit, url: URL): StoreAnswer {
	if (app.inReview && url.searchParams.get("changesInReviewBehavior") === "ERROR_IF_IN_REVIEW") {
		return refusal(400, IN_REVIEW);
	}
	if (app.rejected === true) {
		return refusal(400, NOT_AUTOMATIC);
	}
	app.inReview = false;
	for (const [track, releases] of edit.tracks) {
		app.tracks.set(track, releases);
		app.builds.push(...releases.flatMap(({ versionCodes }) => versionCodes.map(Number)));
	}
	return { body: {}, status: 200 };
}

function uploaded({ produced }: World, edit: OpenEdit, body: Uint8Array): StoreAnswer {
	if (produced === undefined || !Buffer.from(body).equals(produced.content)) {
		return refusal(400, "The file is not an app bundle.");
	}
	edit.uploaded.push(produced.build);
	if (edit.app.savedDuringBuild !== undefined) {
		edit.app.tracks.set("production", [edit.app.savedDuringBuild]);
	}
	return { body: { versionCode: produced.build }, status: 200 };
}

// Play lists a build under the kind of file it came in.
function listed({ apks, builds }: PlayApp, action: string): StoreAnswer {
	const found = builds.filter((build) => apks.includes(build) === (action === "/apks"));
	return { body: found.length === 0 ? {} : { [action.slice(1)]: found.map((versionCode) => ({ versionCode })) }, status: 200 };
}

function validated({ app, tracks, uploaded: added }: OpenEdit): StoreAnswer {
	const releases = [...tracks.values()].flat();
	if (releases.some(({ versionCodes }) => versionCodes.some((code) => ![...app.builds, ...added].includes(Number(code))))) {
		return refusal(400, "The release names a version code that does not exist.");
	}
	return app.draft && releases.some(({ status }) => status !== "draft") ? refusal(400, DRAFT_APP) : { body: {}, status: 200 };
}

function editAnswer(world: World, edit: OpenEdit, action: string, { body, method, url }: StoreRequest): StoreAnswer {
	const { app } = edit;
	if (action === "/bundles" && method === "POST") {
		return uploaded(world, edit, body);
	}
	if (action === "/bundles" || action === "/apks") {
		return listed(app, action);
	}
	if (action === "/tracks" && method === "GET") {
		return { body: { tracks: [...new Set(["qa", ...app.tracks.keys()])].map((track) => ({ track })) }, status: 200 };
	}
	if (action === "/tracks/qa" && method === "PUT") {
		const { releases, track } = JSON.parse(Buffer.from(body).toString("utf8"));
		edit.tracks.set(track, releases);
		return { body: { releases, track }, status: 200 };
	}
	if (action === ":validate") {
		return validated(edit);
	}
	return action === ":commit" && method === "POST" ? commit(app, edit, url) : refusal(404, "Not found");
}

const PLAY_PATH =
	/^(?:\/upload)?\/androidpublisher\/v3\/applications\/(?<appId>[^/]+)\/(?:edits(?:\/(?<editId>[^/:]+)(?<action>.*))?|tracks\/(?<track>[^/]+)\/releases)$/u;

function releasesOn({ tracks }: PlayApp, track: string): StoreAnswer {
	const held = tracks.get(track);
	const releases = held?.map(({ lifecycle = "RELEASE_LIFECYCLE_STATE_PUBLISHED", name }) => ({
		releaseLifecycleState: lifecycle,
		releaseName: name,
	}));
	return releases === undefined ? refusal(404, `Track not found: ${track}.`) : { body: { releases }, status: 200 };
}

// Google Play's publishing API as far as the command uses it, and what its reference says each call does.
export function playAnswer(world: World, request: StoreRequest): StoreAnswer {
	const { authorization, method, url } = request;
	if (authorization !== `Bearer ${PLAY_KEY.token}`) {
		return refusal(401, "Request had invalid authentication credentials.");
	}
	if (!world.play.invited) {
		return refusal(403, "The caller does not have permission");
	}
	const { action = "", appId = "", editId, track } = PLAY_PATH.exec(url.pathname)?.groups ?? {};
	const app = world.play.apps.get(appId);
	if (app === undefined) {
		return refusal(404, `Package not found: ${appId}.`);
	}
	if (track !== undefined) {
		return releasesOn(app, decodeURIComponent(track));
	}
	if (editId === undefined) {
		const id = `edit-${world.play.opened}`;
		world.play.opened += 1;
		world.play.edits.set(id, { app, tracks: new Map(), uploaded: [] });
		return { body: { expiryTimeSeconds: "1800000000", id }, status: 200 };
	}
	const edit = world.play.edits.get(editId);
	if (edit === undefined) {
		return refusal(404, "This edit does not exist.");
	}
	if (method === "DELETE") {
		world.play.edits.delete(editId);
		return { body: undefined, status: 204 };
	}
	const answer = editAnswer(world, edit, action, request);
	if (action === ":commit" && answer.status === 200) {
		world.play.edits.delete(editId);
	}
	return answer;
}
