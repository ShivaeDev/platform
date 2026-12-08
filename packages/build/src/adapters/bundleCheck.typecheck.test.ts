import { bundleCheck } from "#adapters/bundleCheck.ts";

// @ts-expect-error The bundle check takes its old-form folders by name, so a package list cannot pass for them.
void bundleCheck(["pg-boss"]);
