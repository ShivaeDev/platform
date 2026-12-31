import type { Permission } from "@shivaedev/access/permission.ts";
import type { OptionalIdentity, SignedIn } from "#identity.ts";

export type Who = "anybody" | "signedIn" | Permission;

// The compiler prints a parameter's type in the first line of its error, so a sentence there says what to do.
export type SayWho = 'Say who may call this route before its handler: "signedIn", a permission, or "anybody"';
export type NotAnybody = 'This handler reads who is calling: write "signedIn" or a permission';
export type AskItself = 'A route has no OptionalIdentity: write "anybody" and ask resolveSession in the handler';
export type Fits<TWho, R> = [Extract<R, OptionalIdentity>] extends [never]
	? "anybody" extends TWho
		? [Extract<R, SignedIn>] extends [never]
			? TWho
			: NotAnybody
		: TWho
	: AskItself;
