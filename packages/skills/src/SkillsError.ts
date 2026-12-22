import { Data } from "effect";

export class SkillsError extends Data.TaggedError("SkillsError")<{ readonly message: string; readonly cause?: unknown }> {}
