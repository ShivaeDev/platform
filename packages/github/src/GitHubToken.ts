import { Config, Context, Effect, Layer, Option, Redacted } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { type GitHubAppError, type GitHubRateLimited, GitHubTokenError } from "#errors.ts";

type Token = Option.Option<Redacted.Redacted<string>>;
const environmentToken = Config.Redacted("GH_TOKEN").pipe(
	Config.orElse(() => Config.Redacted("GITHUB_TOKEN")),
	Config.option,
);

export class GitHubToken extends Context.Service<GitHubToken, Token | Effect.Effect<Token, GitHubAppError | GitHubRateLimited>>()(
	"@shivaedev/github/GitHubToken",
) {
	static readonly fromEnv = Layer.effect(GitHubToken)(environmentToken);

	static readonly fromEnvOrCli = Layer.effect(GitHubToken)(
		Effect.gen(function* () {
			const token = yield* environmentToken.pipe(Effect.mapError((cause) => new GitHubTokenError({ reason: "config" }, { cause })));
			if (Option.isSome(token)) {
				return token;
			}
			const result = yield* runCommand("gh", ["auth", "token"]).pipe(
				Effect.catchTag("PlatformError", (cause) => Effect.fail(new GitHubTokenError({ reason: "command" }, { cause }))),
			);
			if (result.exitCode !== 0) {
				return yield* Effect.fail(new GitHubTokenError({ reason: "refused" }, { cause: result.exitCode }));
			}
			return Option.some(Redacted.make(result.stdout.trim()));
		}),
	);
}
