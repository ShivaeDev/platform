import { Context, Effect, Layer } from "effect";
import { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import { database } from "#test/postgres/database.ts";

export function releaseHeld(by: "this deployment" | "another deployment") {
	return database.trait("database", `${by} holds the database release`, function* (engine) {
		const release = Context.get(yield* Layer.build(WorkerRelease.layer), WorkerRelease);
		yield* release.setActive(by === "this deployment");
		engine.release = release;
	});
}

export const handedOver = database.trait("jobs", "this deployment has handed the database release to another deployment", (engine) =>
	Effect.suspend(() =>
		engine.release === undefined ? Effect.die(new Error("No database release control was set up")) : engine.release.setActive(false),
	),
);
