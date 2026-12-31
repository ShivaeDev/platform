import type { Permission } from "@shivaedev/access/permission.ts";
import type { Audience } from "#ui/decide.ts";

export type Who = "anybody" | "invited" | "signedIn" | "signedOut" | Permission;

export function audienceOf(who: Who): Audience {
	return typeof who === "string" ? who : { permission: who };
}
