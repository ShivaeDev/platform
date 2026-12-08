import { Schema } from "effect";

// GitHub answers are hostile input: these caps stop an oversized identifier from reaching a consumer's storage or rendering.
// Free text such as bodies, commit messages and patches stays bounded by the response byte limit, since GitHub counts its own limits in characters.
export const Login = Schema.String.check(Schema.isMaxLength(39));
export const Word = Schema.String.check(Schema.isMaxLength(32));
export const Name = Schema.String.check(Schema.isMaxLength(255));
// Forks and workflows choose commit authors and check-run names, and workflow and job names reach 1024 characters.
export const AuthoredName = Schema.String.check(Schema.isMaxLength(1024));
export const Url = Schema.String.check(Schema.isMaxLength(2048));
export const Sha = Schema.String.check(Schema.isMaxLength(64));
export const Path = Schema.String.check(Schema.isMaxLength(4096));
