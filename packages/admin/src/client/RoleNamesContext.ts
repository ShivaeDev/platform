import { createContext } from "react";

// An app provides its role names once around the admin views, so each of them shows the same name for a role.
export const RoleNamesContext = createContext<Readonly<Record<string, string>>>({});
