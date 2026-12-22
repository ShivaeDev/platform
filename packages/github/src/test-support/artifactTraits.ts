import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { ARCHIVE } from "#test/artifactFixture.ts";
import { github } from "#test/github.ts";
import { type ArchiveEntry, zipArchive } from "#test/zipArchive.ts";

export function artifactHolds(description: string, entries: readonly ArchiveEntry[]) {
	return github.trait("github", `artifact 7 is a ZIP with ${description}`, ({ archive }) => {
		archive.archive = { chunks: [zipArchive(entries)] };
	});
}

export const artifactUploadedUnzipped = github.trait("github", "artifact 7 was uploaded as a plain file instead of a ZIP", ({ archive }) => {
	archive.archive = { chunks: ["SF:src/index.ts\nend_of_record\n"] };
});

export function unavailableArtifact(state: "missing" | "expired") {
	const status = state === "missing" ? HttpStatus.fromLiteral("NotFound") : HttpStatus.fromLiteral("Gone");
	return github.trait("github", `artifact 7 is ${state}, so GitHub answers its archive with ${status}`, ({ archive }) => {
		archive.redirect = { status };
	});
}

export const archiveRejected = github.trait("github", "GitHub answers the next archive request with 401 Bad credentials", function* ({ server }) {
	yield* server.scriptFault("artifactRedirect", {
		kind: "status",
		reply: { body: { message: "Bad credentials" }, status: HttpStatus.fromLiteral("Unauthorized") },
	});
});

export const storageSignatureExpired = github.trait(
	"github",
	"the signed storage link has expired, so storage answers 403 AuthenticationFailed",
	({ archive }) => {
		archive.archive = {
			chunks: ['<?xml version="1.0" encoding="utf-8"?><Error><Code>AuthenticationFailed</Code></Error>'],
			headers: { "content-type": "application/xml" },
			status: HttpStatus.fromLiteral("Forbidden"),
		};
	},
);

export const storageHoldsTail = github.trait(
	"github",
	"storage sends the archive's first 8 bytes and holds back its 1 KiB tail",
	function* ({ archive }) {
		const tail = Promise.withResolvers<void>();
		yield* Effect.addFinalizer(() => Effect.sync(() => tail.resolve()));
		archive.archive = {
			chunks: (async function* () {
				yield ARCHIVE.subarray(0, 8);
				await tail.promise;
				yield new Uint8Array(1024);
			})(),
		};
	},
);
