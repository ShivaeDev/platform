import { ConfigProvider, Effect, Option, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { Identity, SessionUser } from "#identity.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { defineSeed } from "#server/better-auth/defineSeed.ts";
import { provisionAdmin } from "#server/better-auth/provisionAdmin.ts";
import type { Callers } from "#test/app/callers.ts";
import { DEFAULT_ROLE } from "#test/app/database.ts";
import { emailOf } from "#test/app/people.ts";
import { type AppRole, Roles } from "#test/app/roles.ts";
import type { State } from "#test/app/state.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

export interface Persona {
	readonly name: string;
	readonly password?: string;
	readonly role: AppRole;
	readonly signsInAs: string;
}

function explained(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

export function provisioningVerbs({ accounts, settings }: State, { named }: Callers, tell: (line: string) => void) {
	const auth = defineAuth({ defaultRole: DEFAULT_ROLE, options: settings.base, roles: Roles });
	// Both commands run beside the app: they read their own environment and open their own connection.
	const command = Effect.fnUntraced(function* <A, E, R>(run: Effect.Effect<A, E, R>, env: Readonly<Record<string, string>>) {
		const { url } = yield* PostgresTestDatabase;
		const environment = ConfigProvider.fromEnvRecord({ ...settings.env, "DATABASE_URL": Redacted.value(url), ...env });
		return yield* answered(run.pipe(Effect.provide(ConfigProvider.layer(environment))), explained);
	});
	return {
		provisionsAdmin: (name: string, password: string = CURRENT_PASSWORD, process: Readonly<Record<string, string>> = {}) => {
			tell(`the operator runs the admin step for ${name} with ${JSON.stringify({ password, ...process })}`);
			const step = Effect.provideService(provisionAdmin(auth, "owner"), ProcessConfigProvider, ConfigProvider.fromEnvRecord(process));
			return command(Effect.as(step, "provisioned"), { "ADMIN_EMAIL": emailOf(name), "ADMIN_PASSWORD": password, "PUBLIC_URL": "" });
		},
		// Each persona's own part of the seed, told as what it sees of its caller and of a row in the database.
		runsSeed: Effect.fnUntraced(function* (personas: readonly Persona[], env: Readonly<Record<string, string>> = {}) {
			tell(`the developer runs the demo seed ${JSON.stringify({ env, personas })}`);
			const ran: Record<string, unknown>[] = [];
			const run = Effect.gen(function* () {
				const { id } = yield* Identity;
				const viewer = Option.map(yield* CurrentViewer, (seen) => seen.id);
				const rows = yield* (yield* SqlClient.SqlClient)`select ${id} as seeded_user_id`;
				const { email, name, permissions, role, ...user } = yield* SessionUser;
				accounts.set(name, { cookie: "", credential: "", session: "", user: { id, name } });
				ran.push({
					email,
					name,
					permissions: permissions?.map((permission) => permission.name),
					role,
					row: JSON.parse(named(JSON.stringify(rows[0]))),
					sameUser: user.id === id && Option.contains(viewer, id),
				});
			});
			const users = personas.map(({ name, password = CURRENT_PASSWORD, role, signsInAs }) => ({
				email: emailOf(signsInAs),
				name,
				password: Redacted.make(password),
				role,
			}));
			const seed = Effect.provideService(defineSeed(auth, { run, users }), ProcessConfigProvider, ConfigProvider.fromEnvRecord({}));
			const answer = yield* command(Effect.as(seed, "seeded"), env);
			return { answer, ran };
		}),
	};
}
