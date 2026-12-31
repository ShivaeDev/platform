import { Layer } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { RpcGroup } from "effect/rpc";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import type { RpcsOf } from "@shivaedev/contract/RpcsOf.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { HostOptions } from "#hostOptions.ts";
import type { LayerPart, Part } from "#ModuleLayer.ts";
import { type HostGiven, redactedHost } from "#redactedHost.ts";
import { servedHost } from "#servedHost.ts";
import type { WrongSetting } from "#WrongSetting.ts";

type ServedApp<TOptions> = ReturnType<
	typeof servedHost<
		RpcsOf<Extract<Part<TOptions, "group">, RpcGroup.Any>>,
		LayerPart<TOptions, "handlers">,
		LayerPart<TOptions, "services">,
		LayerPart<TOptions, "routes">,
		Extract<Layer.Success<LayerPart<TOptions, "sessions">>, SessionPolicy>
	>
>;
type Live = Layer.Success<typeof live>;

// Without a database the one host is every host, so it confirms what each client sent; fresh, so an app's own live server keeps its own Reactivity.
const live = Layer.fresh(LiveServer.layer).pipe(Layer.provideMerge(Reactivity.layer));

export function appHost<TOptions extends HostOptions>(
	options: TOptions & { readonly migrations?: undefined },
): Layer.Layer<
	Layer.Success<ServedApp<TOptions>>,
	Layer.Error<ServedApp<TOptions>> | WrongSetting,
	Exclude<Layer.Services<ServedApp<TOptions>>, HostGiven | Live>
>;
export function appHost(options: HostOptions): Layer.Layer<never, unknown, unknown> {
	const calls = options.group === undefined ? options : { ...options, group: RpcGroup.make().merge(options.group) };
	return redactedHost(options.config?.sensitiveKeys, Layer.empty, (sensitive) => servedHost(calls, sensitive)).pipe(Layer.provide(live));
}
