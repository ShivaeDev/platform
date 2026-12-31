import type { AccountCommands } from "@shivaedev/client/AccountCommands.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";

// What `makeAuth` returns. A page shows a row for each action that the app has.
export interface AccountAuth extends VisitorAuth {
	readonly actions: AccountCommands & VisitorAuth["actions"];
}
