const NAME = "@shivaedev/contract/LastLook";
const LastLook = Symbol.for(NAME);
const LEFT = `${NAME}/left`;
const OPENED = `${NAME}/opened`;

interface StartedPage {
	readonly address: string;
	readonly code: string | null;
	readonly ends: () => void;
	readonly person: string;
	readonly shown?: string;
}
const page: typeof globalThis & { [LastLook]?: StartedPage } = globalThis;

const SHOWS = `((person)=>{
const root=document.getElementById("root");
if(!root)return;
const address=location.pathname+location.search,own=root.style.cssText,code=document.querySelector("script[type=module][src]")?.getAttribute("src")??null;
let look;
const ends=()=>{if(look){look.remove();look=undefined;root.style.cssText=own}};
const page=globalThis[Symbol.for(${JSON.stringify(NAME)})]={address,code,ends,person};
try{for(const key of ${JSON.stringify([LEFT, OPENED])}){
const kept=JSON.parse(localStorage.getItem(key));
if(kept&&kept.code!==code)localStorage.removeItem(key);
else if(kept?.person===person&&kept.addresses.includes(address)){
look=root.cloneNode();
look.removeAttribute("id");
look.innerHTML=kept.html;
root.after(look);
page.shown=kept.addresses.at(-1);
root.style.cssText="position:absolute;visibility:hidden;inset:0 0 auto";
setTimeout(ends,8000);
return}}}catch{}
})`;

// The host writes this into the page it serves to this person. What they last saw at this address, in this release, stands there while the app
// starts behind it. An app that never comes gives the page back after a while. What they typed is missing there, because it may be a password.
export function showsLastLook(person: string): string {
	return `${SHOWS}(${JSON.stringify(person).replaceAll("<", "\\u003c")})`;
}

function addressNow() {
	return location.pathname + location.search;
}

function leavesOutInlineFiles(copy: HTMLElement) {
	for (const element of copy.querySelectorAll("*")) {
		for (const name of element.getAttributeNames()) {
			if (/(?:blob|data):/iu.test(element.getAttribute(name) ?? "")) {
				element.removeAttribute(name);
			}
		}
	}
}

function marksChoices(root: HTMLElement, copy: HTMLElement) {
	const boxes = root.querySelectorAll("input");
	for (const [at, box] of copy.querySelectorAll("input").entries()) {
		box.toggleAttribute("checked", boxes[at]?.checked === true);
	}
	const options = root.querySelectorAll("option");
	for (const [at, option] of copy.querySelectorAll("option").entries()) {
		option.toggleAttribute("selected", options[at]?.selected === true);
	}
}

function drawnBy(root: HTMLElement) {
	const copy = document.importNode(root, true);
	marksChoices(root, copy);
	for (const control of copy.querySelectorAll("form, input, select, textarea, [contenteditable]")) {
		control.setAttribute("inert", "");
	}
	leavesOutInlineFiles(copy);
	return copy.innerHTML;
}

function stored(key: string, value?: string) {
	try {
		if (value === undefined) {
			localStorage.removeItem(key);
		} else {
			localStorage.setItem(key, value);
		}
		return true;
	} catch {
		return false;
	}
}

function keep(key: string, addresses: readonly string[], { code, person }: StartedPage) {
	const root = document.getElementById("root");
	if (root === null || root.querySelector("dialog[open], [data-shown-once]") !== null) {
		return;
	}
	if (!stored(key, JSON.stringify({ addresses, code, html: drawnBy(root), person }))) {
		stored(key);
	}
}

export function lastLook(person: string) {
	const started = page[LastLook];
	if (started?.person !== person) {
		return undefined;
	}
	let openedAt: string | undefined;
	// The address that somebody opens the app at may lead to another one, and the look there stands for both.
	function addresses({ address }: StartedPage) {
		return addressNow() === openedAt ? [address, openedAt] : [addressNow()];
	}
	return {
		arrives: () => {
			openedAt = addressNow();
		},
		keepsLeft: () => keep(LEFT, addresses(started), started),
		keepsOpened: () => keep(OPENED, addresses(started), started),
		shown: started.shown,
		shows: started.ends,
	};
}

export function forgetLooks(): void {
	page[LastLook]?.ends();
	stored(LEFT);
	stored(OPENED);
}
