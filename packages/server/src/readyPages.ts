import { Layer } from "effect";
import { Jobs } from "@shivaedev/admin/Jobs.ts";
import { AppQueues } from "@shivaedev/admin/server/AppQueues.ts";
import { adminPages } from "@shivaedev/admin/server/adminPages.ts";
import { RegisteredQueues } from "@shivaedev/admin/server/RegisteredQueues.ts";
import { Users } from "@shivaedev/admin/Users.ts";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import type { DescribedAuth, DescribedModules } from "#AppDescription.ts";
import { SweepExpiredSessions } from "#sessionSweep.ts";

type RoleAuth = DescribedAuth & { readonly roles: NonNullable<DescribedAuth["roles"]> };
export type ReadyPages<TAuth> = [TAuth] extends [never]
	? never
	: TAuth extends { readonly roles: object }
		? ReturnType<typeof withUsers>
		: ReturnType<typeof withoutUsers>;

function jobsPage(modules: DescribedModules | undefined) {
	return RegisteredQueues.layer.pipe(Layer.provide(Layer.succeed(AppQueues, [...(modules?.queues ?? []), SweepExpiredSessions])));
}

function withUsers(auth: RoleAuth, modules: DescribedModules | undefined) {
	return { ...adminPages(Jobs, Sessions, Users), services: Layer.merge(jobsPage(modules), betterAuthUserDirectory(auth)) };
}

function withoutUsers(modules: DescribedModules | undefined) {
	return { ...adminPages(Jobs, Sessions), services: jobsPage(modules) };
}

export function readyPages(auth: DescribedAuth, modules: DescribedModules | undefined) {
	return auth.roles === undefined ? withoutUsers(modules) : withUsers({ ...auth, roles: auth.roles }, modules);
}
