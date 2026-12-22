import { dirname, join } from "node:path";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Effect, FileSystem, Layer, Schedule, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { CiFailure } from "#ci/Failure.ts";
import { githubLayer } from "#lib/githubLayer.ts";

const PACKING_JOB = "packed consumers";
const ARTIFACT_PREFIX = "packages-";
const ARCHIVES_LIMIT = 100 * 1024 * 1024;

const NOT_FOUND = HttpStatus.fromLiteral("NotFound");

const Artifact = Schema.Struct({ id: Schema.Number, name: Schema.String });
const Job = Schema.Struct({ conclusion: Schema.NullOr(Schema.String), name: Schema.String });

class NotUploadedYet extends Schema.TaggedError<NotUploadedYet>()("NotUploadedYet", {}) {}

// GitHub counts these requests against one hourly limit for the whole repository, so nothing asks more often than this.
export const ASKS_EVERY = "5 seconds";

const uploadedArchives = Effect.fn("Ci.uploadedArchives")(function* (run: string) {
	const github = yield* GitHub;
	// The job comes first: an upload between the two answers is then seen, and never taken for a job that ended without one.
	const jobs = yield* github.listBounded(`${run}/jobs?per_page=100`, Job, 1, { arrayKey: "jobs" });
	const artifacts = yield* github.listBounded(`${run}/artifacts?per_page=100`, Artifact, 1, { arrayKey: "artifacts" });
	const uploads = artifacts.items.filter(({ name }) => name.startsWith(ARTIFACT_PREFIX)).map(({ id }) => id);
	return { conclusion: jobs.items.find(({ name }) => name === PACKING_JOB)?.conclusion ?? undefined, uploads };
});

const askForArchives = Effect.fn("Ci.askForArchives")(function* (repository: string, runId: string) {
	const github = yield* GitHub;
	const { conclusion, uploads } = yield* uploadedArchives(`/repos/${repository}/actions/runs/${runId}`);
	const [artifactId] = uploads;
	if (artifactId !== undefined) {
		const [owner = "", repo = ""] = repository.split("/");
		return yield* github.downloadArtifactArchive({ artifactId, byteLimit: ARCHIVES_LIMIT, owner, repo }).pipe(
			// One of GitHub's servers can name an upload that the next one does not know yet.
			Effect.catchTag("GitHubArtifactError", (error) => Effect.fail(error.status === NOT_FOUND ? new NotUploadedYet() : error)),
		);
	}
	if (conclusion !== undefined) {
		return yield* new CiFailure({ message: `The job "${PACKING_JOB}" ended with ${conclusion} before it uploaded the package archives.` });
	}
	return yield* new NotUploadedYet();
});

export const awaitPackedArchives = Effect.fn("Ci.awaitPackedArchives")(function* (repository: string, runId: string, directory: string) {
	const fs = yield* FileSystem.FileSystem;
	const files = yield* askForArchives(repository, runId).pipe(
		Effect.retry({
			schedule: backoff("1 second", "8 seconds"),
			times: 5,
			while: (error) => error._tag !== "NotUploadedYet" && error._tag !== "CiFailure",
		}),
		Effect.retry({ schedule: Schedule.spaced(ASKS_EVERY), while: (error) => error._tag === "NotUploadedYet" }),
	);
	yield* Effect.forEach(
		files,
		Effect.fnUntraced(function* ({ bytes, path }) {
			const target = join(directory, path);
			yield* fs.makeDirectory(dirname(target), { recursive: true });
			yield* fs.writeFile(target, bytes);
		}),
		{ discard: true },
	);
	return files.length;
});

if (import.meta.main) {
	NodeRuntime.runMain(
		Effect.gen(function* () {
			const count = yield* awaitPackedArchives(yield* Config.String("GITHUB_REPOSITORY"), yield* Config.String("GITHUB_RUN_ID"), ".ci/packages");
			yield* Effect.logInfo(`Downloaded ${count} files with the package archives.`);
		}).pipe(Effect.provide(Layer.merge(githubLayer, NodeServices.layer))),
	);
}
