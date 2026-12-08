import { Schema } from "effect";
import { AuthoredName, Path, Sha, Url, Word } from "#answerStrings.ts";
import { PullRequestFile, User } from "#repositorySchemas.ts";

const CommitIdentity = Schema.Struct({ date: Word, email: AuthoredName, name: AuthoredName });
const CommitData = Schema.Struct({
	author: Schema.NullOr(CommitIdentity),
	committer: Schema.NullOr(CommitIdentity),
	message: Schema.String,
	tree: Schema.Struct({ sha: Sha, url: Url }),
});

const commitFields = {
	author: Schema.NullOr(User),
	commit: CommitData,
	committer: Schema.NullOr(User),
	htmlUrl: Url,
	parents: Schema.Array(Schema.Struct({ sha: Sha, url: Url })),
	sha: Sha,
};

export const Commit = Schema.Struct(commitFields).pipe(Schema.encodeKeys({ htmlUrl: "html_url" }));

export const CommitDetail = Schema.Struct({
	...commitFields,
	files: Schema.optional(Schema.Array(PullRequestFile)),
	stats: Schema.Struct({ additions: Schema.Number, deletions: Schema.Number, total: Schema.Number }),
}).pipe(Schema.encodeKeys({ htmlUrl: "html_url" }));

export const Comparison = Schema.Struct({
	aheadBy: Schema.Number,
	behindBy: Schema.Number,
	commits: Schema.Array(Commit),
	files: Schema.optional(Schema.Array(PullRequestFile)),
	status: Schema.Literals(["diverged", "ahead", "behind", "identical"]),
	totalCommits: Schema.Number,
}).pipe(Schema.encodeKeys({ aheadBy: "ahead_by", behindBy: "behind_by", totalCommits: "total_commits" }));

export const GitTree = Schema.Struct({
	sha: Sha,
	tree: Schema.Array(
		Schema.Struct({
			mode: Word,
			path: Path,
			sha: Sha,
			size: Schema.optional(Schema.Number),
			type: Schema.Literals(["blob", "tree", "commit"]),
			url: Schema.optional(Url),
		}),
	),
	truncated: Schema.Boolean,
	url: Url,
});
