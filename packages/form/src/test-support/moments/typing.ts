import { FormMessage } from "#ui/core/FormMessage.ts";

export function typing(path: string, value: unknown) {
	return FormMessage.Changed({ also: {}, at: null, done: false, path, value });
}
