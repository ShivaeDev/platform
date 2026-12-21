import { Schema } from "effect";
import { Login, Name, Path, Sha, Url, Word } from "#answerStrings.ts";

export const User = Schema.Struct({
	avatarUrl: Url,
	htmlUrl: Url,
	id: Schema.Number,
	login: Login,
	type: Word,
}).pipe(Schema.encodeKeys({ avatarUrl: "avatar_url", htmlUrl: "html_url" }));

export const Issue = Schema.Struct({
	body: Schema.NullOr(Schema.String),
	closedAt: Schema.NullOr(Word),
	createdAt: Word,
	htmlUrl: Url,
	id: Schema.Number,
	labels: Schema.Array(Schema.Union([Name, Schema.Struct({ name: Schema.optional(Name) })])),
	number: Schema.Number,
	pullRequest: Schema.optional(Schema.Struct({ url: Url })),
	state: Schema.Literals(["open", "closed"]),
	stateReason: Schema.optional(Schema.NullOr(Word)),
	title: Schema.String,
	updatedAt: Word,
	user: Schema.NullOr(User),
}).pipe(
	Schema.encodeKeys({
		closedAt: "closed_at",
		createdAt: "created_at",
		htmlUrl: "html_url",
		pullRequest: "pull_request",
		stateReason: "state_reason",
		updatedAt: "updated_at",
	}),
);

const PullRequestBranch = Schema.Struct({ ref: Name, sha: Sha });

export const PullRequest = Schema.Struct({
	base: PullRequestBranch,
	closedAt: Schema.NullOr(Word),
	createdAt: Word,
	draft: Schema.optional(Schema.Boolean),
	head: PullRequestBranch,
	htmlUrl: Url,
	mergeCommitSha: Schema.NullOr(Sha),
	merged: Schema.Boolean,
	mergedAt: Schema.NullOr(Word),
	number: Schema.Number,
	state: Schema.Literals(["open", "closed"]),
	title: Schema.String,
	updatedAt: Word,
	user: User,
}).pipe(
	Schema.encodeKeys({
		closedAt: "closed_at",
		createdAt: "created_at",
		htmlUrl: "html_url",
		mergeCommitSha: "merge_commit_sha",
		mergedAt: "merged_at",
		updatedAt: "updated_at",
	}),
);

export const PullRequestFile = Schema.Struct({
	additions: Schema.Number,
	changes: Schema.Number,
	deletions: Schema.Number,
	filename: Path,
	patch: Schema.optional(Schema.String),
	previousFilename: Schema.optional(Path),
	sha: Sha,
	status: Word,
}).pipe(Schema.encodeKeys({ previousFilename: "previous_filename" }));

export const CollaboratorPermission = Schema.Struct({
	permission: Word,
	roleName: Name,
	user: User,
}).pipe(Schema.encodeKeys({ roleName: "role_name" }));
