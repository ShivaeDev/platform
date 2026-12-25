import { Config, Context, type Effect, Layer, type Option, type Redacted } from "effect";
import type { GitHubAppError, GitHubRateLimited } from "#errors.ts";

type Token = Option.Option<Redacted.Redacted<string>>;
const environmentToken: Config.Config<Token> = Config.Redacted("GH_TOKEN").pipe(
	Config.orElse(() => Config.Redacted("GITHUB_TOKEN")),
	Config.option,
);

export class GitHubToken extends Context.Service<GitHubToken, Token | Effect.Effect<Token, GitHubAppError | GitHubRateLimited>>()(
	"@shivaedev/github/GitHubToken",
) {
	static readonly layer = (config: Config.Config<Token> = environmentToken) => Layer.effect(GitHubToken)(config);
}
