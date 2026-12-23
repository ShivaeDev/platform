import { createContext, useContext } from "react";
import { refuseOutsideApp } from "#client/adapters/refuseOutsideApp.ts";
import type { RegisteredAuth } from "#client/module.ts";

export const AuthContext = createContext<RegisteredAuth | undefined>(undefined);

export function useAuth(): RegisteredAuth {
	return refuseOutsideApp(useContext(AuthContext));
}
