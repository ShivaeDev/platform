import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordToken } from "#DiscordToken.ts";
import { GatewayTransport } from "#GatewayTransport.ts";
import { run } from "#gateway/run.ts";
import { DiscordRest } from "#rest/service.ts";

export const DiscordGateway = defineService({
	id: "@shivaedev/discord/DiscordGateway",
	initialize: Effect.void,
	methods: () => ({ run }),
	requires: [DiscordConfig, DiscordRest, DiscordToken, GatewayTransport],
});
