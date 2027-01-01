import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Router } from "effect/ui";
import type { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import type { ForSignedIn } from "@shivaedev/client/ui/needs.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { NeedsAccount } from "#account.ts";

// What every part of the settings finds on the page of somebody who is signed in.
export type Needs = AtomRegistry | ForSignedIn | GoTo | NeedsAccount | Router.Services | SendCommand;
