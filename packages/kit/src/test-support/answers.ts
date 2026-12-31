import { send } from "@shivaedev/client/ui/send.ts";
import { api } from "#test/uses/api.ts";

export function asks(title: string) {
	return { confirm: "Yes", description: "Gone", title };
}

export function removes(id: string) {
	return send(api.queue.remove, { id });
}

export function saves(on: boolean) {
	return send(on ? api.assistant.allow : api.assistant.disallow, {});
}

export function namesOf(has: (id: string) => boolean) {
	return has("a leaves") ? ["b", "c"] : ["a", "b", "c"];
}
