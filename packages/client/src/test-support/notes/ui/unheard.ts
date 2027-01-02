import { Command, Component } from "effect/ui";

// For a command whose answer nobody waits for: the corner of the page tells what came of it.
export const unheard = Command.match({ onFailure: () => Component.noop, onSuccess: () => Component.noop });
