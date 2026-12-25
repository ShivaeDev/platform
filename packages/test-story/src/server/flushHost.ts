import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { OtlpExporter } from "effect/observability";

const UNEXPORTED =
	"The host's context carries no OTLP exporter to flush.\nhelp: Set the host's OTEL_EXPORTER_OTLP_ENDPOINT to the receiver's url before building it, and provide the context the host was built into.";

export const flushHost = Effect.flatMap(
	Effect.serviceOption(OtlpExporter.Flusher),
	Option.match({ onNone: () => Effect.die(new Error(UNEXPORTED)), onSome: (flusher) => flusher.flush }),
);
