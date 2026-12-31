import { configDefaults } from "vitest/config";

// Vitest prints only what failed when an agent reads along, and its choice stands first in the list.
export const [printing = "default"] = configDefaults.reporters;
