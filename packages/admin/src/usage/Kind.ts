import { Schema } from "effect";

// The host counts operations and the phones that ask it for a newer page. A number is one the app counts itself with countUsage.
export const UsageKind = Schema.Literals(["number", "operation", "phone"]);
