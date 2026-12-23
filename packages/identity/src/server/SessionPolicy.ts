import { Context } from "effect";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import type { NativeOrigins } from "#server/NativeOrigins.ts";
import type { OriginPolicy } from "#server/origin.ts";
import type { SessionProvider, SessionShape } from "#server/session.ts";

export class SessionPolicy extends Context.Service<
	SessionPolicy,
	{
		// The names that the app gave the tables and columns of its sessions and people.
		readonly authTables?: {
			readonly session: Readonly<Record<"createdAt" | "expiresAt" | "table" | "updatedAt" | "userId", string>>;
			readonly user: Readonly<Record<"email" | "name" | "table", string>>;
		};
		readonly nativeOrigins?: NativeOrigins | undefined;
		readonly origin: OriginPolicy;
		readonly provider: SessionProvider<SessionShape>;
		readonly roles?: RoleSet;
	}
>()("@shivaedev/identity/SessionPolicy") {}
