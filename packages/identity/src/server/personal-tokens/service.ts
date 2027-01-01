import { Digest, SecureRandom } from "effect/crypto";
import { SqlClient } from "effect/sql";
import { defineService } from "@shivaedev/service/defineService.ts";
import { create } from "#server/personal-tokens/create.ts";
import { TokenPrefix } from "#server/personal-tokens/Prefix.ts";
import { PersonalTokenRows } from "#server/personal-tokens/Rows.ts";
import { recognizes } from "#server/personal-tokens/recognizes.ts";
import { use } from "#server/personal-tokens/use.ts";

// An app without personal tokens does not provide it, which is how the MCP server knows.
export const PersonalTokenStore = defineService({
	id: "@shivaedev/identity/PersonalTokenStore",
	methods: () => ({ create, recognizes, use }),
	requires: [PersonalTokenRows, TokenPrefix, Digest.Digest, SecureRandom.SecureRandom, SqlClient.SqlClient],
});
