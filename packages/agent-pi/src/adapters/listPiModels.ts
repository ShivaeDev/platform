import { Effect } from "effect";
import { unavailable } from "#failure.ts";
import { PiSdk } from "#PiSdk.ts";
import { piEfforts } from "#thinkingLevel.ts";

export const listPiModels = PiSdk.pipe(
	Effect.flatMap(({ use }) =>
		use((sdk) => Effect.tryPromise({ catch: unavailable, try: async () => (await sdk.ModelRuntime.create()).getAvailable() })),
	),
	Effect.map((models) =>
		models.map((model, index) => ({
			efforts: piEfforts,
			id: `${model.provider}/${model.id}`,
			isDefault: index === 0,
			name: `${model.name} (${model.provider})`,
		})),
	),
);
