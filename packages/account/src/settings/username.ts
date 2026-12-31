import type { Html } from "effect/ui/html";

// A password manager saves a new password under this address. Without it, it asks for one or changes another account's.
export function username<M>(h: Html.H<M>, email: string) {
	return h.input.attrs({ autocomplete: "username", hidden: "", name: "username", readonly: "", type: "text" }).value(email);
}
