import { useContext } from "react";
import { RoleNamesContext } from "#client/RoleNamesContext.ts";

export function useRoleName() {
	const names = useContext(RoleNamesContext);
	return (role: string) => (Object.hasOwn(names, role) ? names[role] : undefined) ?? role;
}
