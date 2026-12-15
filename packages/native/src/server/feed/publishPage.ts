import { Clock, Console, Effect, Option } from "effect";
import { Digest } from "effect/crypto";
import { buildWeb } from "#buildWeb.ts";
import { FEED_FILE, UPDATE_FOLDER } from "#feed/PageRelease.ts";
import { PublishFailed } from "#feed/PublishFailed.ts";
import { pageIdentity } from "#feed/pageIdentity.ts";
import { ignoreGenerated } from "#ignoreGenerated.ts";
import { installedVite } from "#installed.ts";
import { planOutput, writeOutput } from "#output.ts";
import { readRecord, writeRecord } from "#projects/record.ts";
import { readDeclaration } from "#readDeclaration.ts";
import { archivePage } from "#server/feed/archivePage.ts";
import { SIGNING_KEY, signingKey } from "#server/feed/signingKey.ts";
import { signRelease } from "#server/feed/signRelease.ts";

const NO_UPDATE = new Map<string, Uint8Array>();

// Builds the page as sync does and writes its archive and the signed release for the host to serve. Without the key it still builds the
// page, so a mistake in it shows everywhere, and leaves nothing that a host could serve.
export const publishPage = Effect.fn("Native.publishPage")(function* (root: string) {
	const app = yield* readDeclaration(root);
	const updates = app.parts?.updates;
	if (updates === undefined) {
		return yield* new PublishFailed({ message: "src/nativeApp.ts declares no updates among its parts, so no phone would ask for this one" });
	}
	const digest = yield* Digest.Digest;
	const record = yield* readRecord(root, UPDATE_FOLDER);
	const key = yield* signingKey;
	const files = yield* buildWeb(root, yield* installedVite(root), undefined);
	const bytes = yield* archivePage(files);
	const archive = yield* digest.digestHex(Digest.sha256, bytes);
	const iat = Math.floor((yield* Clock.currentTimeMillis) / 1000);
	const release = { archive, channel: "stable", iat, minimumBuild: updates.minimumBuild, page: yield* pageIdentity(files) } as const;
	const made = Option.isNone(key)
		? NO_UPDATE
		: new Map([
				[`${archive}.zip`, bytes],
				[FEED_FILE, new TextEncoder().encode(JSON.stringify({ release: yield* signRelease(app, updates.publicKey, release, key.value) }))],
			]);
	const output = yield* planOutput(root, { files: made, folder: UPDATE_FOLDER, record });
	yield* ignoreGenerated(root, [UPDATE_FOLDER], []);
	yield* writeOutput(root, output);
	yield* writeRecord(root, UPDATE_FOLDER, { files: [...made.keys()], linked: "" });
	yield* Console.log(
		Option.isNone(key)
			? `${UPDATE_FOLDER}/ holds no update, because ${SIGNING_KEY} is not set. Only the build for production needs it`
			: `${UPDATE_FOLDER}/ holds the signed update, for Android from build ${updates.minimumBuild.android} and for iOS from build ${updates.minimumBuild.ios}`,
	);
});
