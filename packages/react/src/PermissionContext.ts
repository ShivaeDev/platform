import { createContext } from "react";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";

// The boundary supplies the router's not-found throw, so a query hook answers a refusal without importing the router.
export const PermissionContext = createContext<{ readonly refused: () => never; readonly session: PermissionSession | null | undefined } | undefined>(
	undefined,
);
