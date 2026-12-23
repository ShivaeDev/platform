import { Clock, Console, Effect, Option, type Redacted } from "effect";
import { Digest } from "effect/crypto";
import { buildWeb } from "#buildWeb.ts";
import { CAPACITOR, NO_BUILD } from "#feed/capacitorShell.ts";
import { FEED_FILE, UPDATE_FOLDER } from "#feed/PageRelease.ts";
import { PublishFailed } from "#feed/PublishFailed.ts";
import { pageIdentity } from "#feed/pageIdentity.ts";
import { SIGNING_KEY, signingKey } from "#feed/signingKey.ts";
import { stampPage } from "#feed/stampPage.ts";
import { ignoreGenerated } from "#ignoreGenerated.ts";
import { installedVite } from "#installed.ts";
import type { NativeApp } from "#NativeApp.ts";
import { planOutput, writeOutput } from "#output.ts";
import { readRecord, writeRecord } from "#projects/record.ts";
import { readDeclaration } from "#readDeclaration.ts";
import { sealArchive } from "#server/feed/adapters/sealArchive.ts";
import { archivePage } from "#server/feed/archivePage.ts";
import { earlierRelease } from "#server/feed/earlierRelease.ts";
import { signRelease } from "#server/feed/signRelease.ts";

const NO_UPDATE = new Map<string, Uint8Array>();

type Updates = NonNullable<NonNullable<NativeApp["parts"]>["updates"]>;

interface Page {
	readonly archive: string;
	readonly builtAt: number;
	readonly bytes: Uint8Array;
	readonly page: string;
}

const signedUpdate = Effect.fn("Native.signedUpdate")(function* (
	app: NativeApp,
	{ minimumBuild, publicKey }: Updates,
	{ archive, builtAt, bytes, page }: Page,
	key: Redacted.Redacted,
) {
	const sealed = yield* sealArchive(bytes, archive, key).pipe(
		Effect.mapError(() => new PublishFailed({ message: `${SIGNING_KEY} is no RSA key of 2048 bits that shivaedev-native updates keys wrote` })),
	);
	const release = {
		archive,
		channel: "stable",
		checksum: sealed.checksum,
		iat: builtAt,
		minimumBuild: NO_BUILD,
		page,
		sessionKey: sealed.sessionKey,
		shell: { capacitor: CAPACITOR, minimumBuild },
	} as const;
	const token = yield* signRelease(app, publicKey, release, key);
	return new Map([
		[`${archive}.zip`, sealed.bytes],
		[FEED_FILE, new TextEncoder().encode(JSON.stringify({ release: token }))],
	]);
});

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
	const page = yield* pageIdentity(files);
	const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
	// A changed page must be newer than the one before it, also when both were built in the same second.
	const builtAt = Option.match(yield* earlierRelease(root), {
		onNone: () => now,
		onSome: (earlier) => (earlier.page === page ? earlier.iat : Math.max(now, earlier.iat + 1)),
	});
	const bytes = yield* archivePage(stampPage(files, { builtAt, page }));
	const archive = yield* digest.digestHex(Digest.sha256, bytes);
	const made = Option.isNone(key) ? NO_UPDATE : yield* signedUpdate(app, updates, { archive, builtAt, bytes, page }, key.value);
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
