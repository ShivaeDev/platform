import { Layer } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { RpcGroup } from "effect/rpc";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import type { RpcsOf } from "@shivaedev/contract/RpcsOf.ts";
import type { HostOptions } from "#HostOptions.ts";
import type { LayerPart, Part } from "#ModuleLayer.ts";
import { type HostGiven, redactedHost } from "#redactedHost.ts";
import { servedHost } from "#servedHost.ts";
import { nobody } from "#test/nobody.ts";
import type { WrongSetting } from "#WrongSetting.ts";

type Bare = Partial<HostOptions>;
type ServedApp<TOptions> = ReturnType<
	typeof servedHost<
		RpcsOf<Extract<Part<TOptions, "group">, RpcGroup.Any>>,
		LayerPart<TOptions, "handlers">,
		LayerPart<TOptions, "services">,
		LayerPart<TOptions, "routes">
	>
>;
type Live = Layer.Success<typeof live>;

// This one host is every host, so it confirms what each client sent; fresh, so a kit's own live server keeps its own Reactivity.
const live = Layer.fresh(LiveServer.layer).pipe(Layer.provideMerge(Reactivity.layer));

// The serving half of `webHost` alone, for kits whose engine is not an app and has no database of its own.
export function bareHost<TOptions extends Bare>(
	options: TOptions,
): Layer.Layer<
	Layer.Success<ServedApp<TOptions>>,
	Layer.Error<ServedApp<TOptions>> | WrongSetting,
	Exclude<Layer.Services<ServedApp<TOptions>>, HostGiven | Live>
>;
export function bareHost({
	group = RpcGroup.make(),
	handlers = Layer.empty,
	sessions = nobody,
	...options
}: Bare): Layer.Layer<never, unknown, unknown> {
	const calls = { ...options, group: RpcGroup.make().merge(group), handlers, sessions };
	return redactedHost(options.config?.sensitiveKeys, Layer.empty, (sensitive) => servedHost(calls, sensitive)).pipe(Layer.provide(live));
}
