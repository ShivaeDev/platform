import { Config, ConfigProvider, Effect, Redacted } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { AdminPasswordLength } from "#server/better-auth/AdminPasswordLength.ts";
import { assignRole } from "#server/better-auth/assignRole.ts";
import type { DeclaredOptions, RoleAuthDeclaration } from "#server/better-auth/define.ts";
import { isLocalDatabase } from "#server/better-auth/isLocalDatabase.ts";
import { mountedUserProvisioning } from "#server/better-auth/mountedUserProvisioning.ts";
import { UnverifiedAdminEmail } from "#server/better-auth/UnverifiedAdminEmail.ts";
import { UserProvisioning } from "#server/UserProvisioning.ts";

const development = ConfigProvider.fromUnknown({ "NODE_ENV": "development" });

// Provisioning skips Better Auth's sign-up endpoint, so it applies the endpoint's password limits itself.
const adminPassword = Effect.fnUntraced(function* ({ emailAndPassword }: Pick<DeclaredOptions, "emailAndPassword">) {
	const password = yield* Config.Redacted("ADMIN_PASSWORD").pipe(Config.withDefault(Redacted.make("")));
	const { maxPasswordLength: maximum = 128, minPasswordLength: minimum = 8 } = emailAndPassword ?? {};
	const length = Redacted.value(password).length;
	return length < minimum || length > maximum ? yield* new AdminPasswordLength({ maximum, minimum }) : password;
});

export const provisionAdmin = Effect.fn("Identity.provisionAdmin")(function* <TRole extends string>(
	auth: RoleAuthDeclaration<TRole>,
	role: NoInfer<TRole>,
) {
	const email = yield* Config.String("ADMIN_EMAIL");
	const name = yield* Config.String("ADMIN_NAME").pipe(Config.withDefault("Administrator"));
	const password = auth.codes === true ? undefined : yield* adminPassword(auth.options);
	const url = yield* Config.Redacted("DATABASE_URL");
	const environment = yield* ProcessConfigProvider;
	return yield* Effect.gen(function* () {
		const user = yield* (yield* UserProvisioning).findOrCreateUser({ email, name, ...(password !== undefined && { password }) });
		if (!user.emailVerified) {
			return yield* new UnverifiedAdminEmail({ email: user.email });
		}
		yield* assignRole(auth, user.id, role);
		return { email: user.email, id: user.id, name: user.name };
	}).pipe(
		Effect.provide(mountedUserProvisioning(auth)),
		Effect.provide(postgresLayer(url)),
		Effect.scoped,
		// The command runs without the NODE_ENV that the development server sets, so a local database tells that this is a developer's machine.
		Effect.provideService(ProcessConfigProvider, isLocalDatabase(url) ? ConfigProvider.orElse(environment, development) : environment),
	);
});
