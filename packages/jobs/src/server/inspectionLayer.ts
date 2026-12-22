import { type Context, Layer } from "effect";
import { inspection } from "#server/adapters/inspection.ts";
import { operationsLayer } from "#server/operationsLayer.ts";
import type { PgBossInspectionService } from "#server/PgBossInspection.ts";
export function inspectionLayer<TIdentifier extends string>(service: Context.Service<TIdentifier, PgBossInspectionService>) {
	return Layer.effect(service, inspection()).pipe(Layer.provide(operationsLayer([])));
}
