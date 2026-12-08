import { createContext } from "react";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";

export const PermissionContext = createContext<{ readonly session: PermissionSession | null | undefined } | undefined>(undefined);
