import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";

export function usersUnavailable() {
	return new AuthUnavailable({ message: "Could not access app users" });
}
