import { Schema } from "effect";

// An operation is counted by the host; a number is one the app counts itself with countUsage.
export const UsageKind = Schema.Literals(["number", "operation"]);
