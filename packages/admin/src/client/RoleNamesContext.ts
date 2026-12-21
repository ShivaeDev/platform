import { createContext } from "react";

// The admin area states its role names once, so every view inside it shows the same name for a role.
export const RoleNamesContext = createContext<Readonly<Record<string, string>>>({});
