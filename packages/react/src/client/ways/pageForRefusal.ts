// The provider's refusal comes back to the page it was asked on. What an earlier one left in the address goes.
export function pageForRefusal(href: string): string {
	return new URL(href.replace(/[?&]error=.*$/u, ""), window.location.origin).href;
}
