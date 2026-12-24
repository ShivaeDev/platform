import { Context, Layer, Queue } from "effect";
import type { Use } from "@shivaedev/admin/server/usage/record.ts";
import type { AppDescription } from "#AppDescription.ts";

const WAITING_USES = 10_000;

// What people used since the last write. An app whose sign-in has no roles has nobody who could read it, so it counts nothing.
export const WaitingUses = Context.Reference<Queue.Queue<Use> | undefined>("@shivaedev/server/WaitingUses", { defaultValue: () => undefined });

export function waitingUses({ auth }: AppDescription) {
	return auth?.roles === undefined ? Layer.empty : Layer.effect(WaitingUses, Queue.dropping<Use>(WAITING_USES));
}
