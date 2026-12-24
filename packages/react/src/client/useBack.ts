import { useCanGoBack, useRouter } from "@tanstack/react-router";

// The first page of a visit, for example one opened from a link, has nothing of the app to go back to.
export function useBack(fallback: () => void) {
	const { history } = useRouter();
	const canGoBack = useCanGoBack();
	return () => {
		if (canGoBack) {
			history.back();
		} else {
			fallback();
		}
	};
}
