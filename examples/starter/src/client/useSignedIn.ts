import { useRouter } from "@tanstack/react-router";

export function useSignedIn(): boolean {
	const session = useRouter().options.context.session();
	return session !== null && session !== undefined;
}
