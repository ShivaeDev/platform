// No VoiceOver says which one of a list beside a text is highlighted. Any other screen reader does, and would say it twice.
export function saidOf(offers: readonly { readonly label: string }[], active: number) {
	const offer = offers[active];
	if (offer === undefined) {
		return "";
	}
	const isApple = /Mac|iPhone|iPad/u.test(navigator.userAgent);
	return isApple
		? `${offer.label}, ${active + 1} of ${offers.length} suggestions`
		: `${offers.length} ${offers.length === 1 ? "suggestion" : "suggestions"}`;
}
