import { Config, Context, Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Migrator } from "effect/sql";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appModules } from "#appModules.ts";
import type { HostState } from "#test/app-host/state.ts";
import { type Members, type Modules, notesModule, sessions } from "#test/notes-app/host.ts";
import { APP_WORDS } from "#test/notes-app/wordsShown.ts";
import { webHost } from "#webHost.ts";

export class WrongSettings extends Schema.TaggedError<WrongSettings>()("WrongSettings", { message: Schema.String }) {}

class Workspace extends Context.Service<Workspace, string>()("@shivaedev/server/test/notes-app/Workspace") {}

interface Notes {
	readonly ledger: string[];
	readonly members: Members;
	readonly modules: Modules;
}

function answers(url: string) {
	return Effect.promise(() =>
		fetch(url).then(
			() => "calls are answered",
			() => "calls are refused",
		),
	);
}

// A host whose every step of the start tells what it did and whether the host already answered at that moment.
export function stagedHost({ ledger, members, modules }: Notes, migration: "applied" | "missing") {
	return (state: HostState) => {
		const step = Effect.fnUntraced(function* (done: string) {
			ledger.push(`${done}, ${yield* answers(`http://127.0.0.1:${state.env.PORT}/health`)}`);
		});
		const settings = Layer.effect(
			Workspace,
			Effect.gen(function* () {
				yield* step("settings read");
				const name = yield* Config.String("WORKSPACE");
				if (name === "") {
					const wrong = new WrongSettings({ message: "No workspace at postgres://notes:hidden-password@localhost/notes" });
					yield* Effect.logError("Settings are wrong", wrong).pipe(
						Effect.annotateLogs({ app: "notes", password: "hidden-annotation", workspace: "hidden-workspace" }),
					);
					return yield* wrong;
				}
				yield* Effect.addFinalizer(() => Effect.sync(() => ledger.push("settings closed")));
				return name;
			}),
		);
		const staged = {
			migrations: {
				loader: Effect.andThen(
					Workspace.use((name) => step(`migrations of ${name} checked`)),
					Migrator.fromRecord(migration === "applied" ? {} : { "003_staged": Effect.void }),
				),
			},
			name: "staged",
			services: Layer.effectDiscard(step("services opened")),
		};
		const web = Effect.gen(function* () {
			yield* step(`web options made for ${yield* Workspace}`);
			return {
				routes: HttpRouter.use((router) =>
					Effect.andThen(step("routes built"), router.add("GET", "/about", HttpServerResponse.text("Notes for everybody"))),
				),
				sessions: Layer.succeed(SessionPolicy, sessions(members)),
			};
		});
		return webHost(
			{
				database: { settings: {} },
				modules: appModules([notesModule(ledger), modules.coaching, modules.published, modules.statistics, staged], { wording: APP_WORDS }),
				preflight: settings,
				sensitiveKeys: ["workspace"],
			},
			web,
		);
	};
}
