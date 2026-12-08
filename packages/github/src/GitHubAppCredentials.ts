import { Context } from "effect";
import type { AppSigner } from "#appJwt.ts";

export const GitHubAppCredentials = Context.Service<{ readonly signer: AppSigner }>("@shivaedev/github/AppCredentials");
