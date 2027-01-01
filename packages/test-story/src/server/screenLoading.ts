import { screenQueries } from "#server/adapters/screenQueries.ts";
import { type ScreenStyles, screenStyles } from "#server/screenStyles.ts";
import { screenWords } from "#server/screenText.ts";

export function screenLoading(root: () => HTMLElement, dialogs: boolean) {
	const queries = screenQueries(root, dialogs);
	const indicators = '[role~="status"],[aria-busy="true"],dialog[open],[role~="dialog"],[role~="alertdialog"]';
	function visible(element: HTMLElement, styles: ScreenStyles) {
		return element.isConnected && element.closest("dialog:not([open])") === null && styles.isReachable(element);
	}
	return () => {
		const current = root();
		const styles = screenStyles();
		if ([current, ...queries.query(indicators)].some((element) => element.matches(indicators) && visible(element, styles))) {
			return true;
		}
		return [current, ...queries.query("*")].some(
			(element) => visible(element, styles) && /^Loading(?:…|\.{3})$/iu.test(screenWords(element, styles)),
		);
	};
}
