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
	title: Schema.String,
	updatedAt: Word,
	user: Schema.NullOr(User),
}).pipe(
	Schema.encodeKeys({ closedAt: "closed_at", createdAt: "created_at", htmlUrl: "html_url", pullRequest: "pull_request", updatedAt: "updated_at" }),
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

// GitHub's schema allows a null user, and older GitHub Enterprise Server versions answer without role_name.
export const CollaboratorPermission = Schema.Struct({
	permission: Word,
	roleName: Schema.optional(Name),
	user: Schema.optional(Schema.NullOr(User)),
}).pipe(Schema.encodeKeys({ roleName: "role_name" }));
