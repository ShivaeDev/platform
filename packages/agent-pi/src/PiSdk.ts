import type {
	AgentSession,
	CreateAgentSessionOptions,
	DefaultResourceLoader,
	ModelRuntime,
	ResourceLoader,
	SessionManager,
} from "@earendil-works/pi-coding-agent";
import { Context, Effect } from "effect";
import { loadSdk } from "#adapters/loadSdk.ts";
import type { unavailable } from "#failure.ts";

export type PiSession = Pick<AgentSession, "abort" | "dispose" | "prompt" | "sessionFile" | "sessionId" | "subscribe">;
export type PiModelRuntime = Pick<ModelRuntime, "getAvailable">;
export type PiResourceLoader = Pick<ResourceLoader, "reload">;
export type PiSessionOptions<TRuntime, TLoader> = Omit<CreateAgentSessionOptions, "modelRuntime" | "resourceLoader"> & {
	modelRuntime?: TRuntime;
	resourceLoader?: TLoader;
};

export interface PiSdkPort<TRuntime extends PiModelRuntime, TLoader extends PiResourceLoader> {
	readonly createAgentSession: (options?: PiSessionOptions<TRuntime, TLoader>) => Promise<{ readonly session: PiSession }>;
	readonly DefaultResourceLoader: new (options: NonNullable<ConstructorParameters<typeof DefaultResourceLoader>[0]>) => TLoader;
	readonly getAgentDir: () => string;
	readonly ModelRuntime: { readonly create: () => Promise<TRuntime> };
	readonly SessionManager: Pick<typeof SessionManager, "create" | "open">;
}

type UsePiSdk<A, E, R> = <TRuntime extends PiModelRuntime, TLoader extends PiResourceLoader>(
	sdk: PiSdkPort<TRuntime, TLoader>,
) => Effect.Effect<A, E, R>;

// The backend only hands its own runtime and loader back to the SDK that made them, so the port stays generic over both and a kit can script the peer through the environment instead of replacing the module.
export const PiSdk = Context.Reference<{
	readonly use: <A, E, R>(use: UsePiSdk<A, E, R>) => Effect.Effect<A, E | ReturnType<typeof unavailable>, R>;
}>("@shivaedev/agent-pi/PiSdk", {
	defaultValue: () => ({ use: (use) => Effect.flatMap(loadSdk, (sdk) => use(sdk)) }),
});
