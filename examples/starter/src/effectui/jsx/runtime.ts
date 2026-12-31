import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type Tag = Html.ContainerTag | Html.VoidTag;
export type PropsOf<M, K extends Tag> = {
	readonly [E in keyof Html.EventsOf<K> & string as `on${E}`]?: View.Handler<M, Html.EventsOf<K>[E]>;
} & { readonly [A in keyof Html.Attributes as string extends A ? never : A]?: Html.Attributes[A] } & {
	readonly [A in "autocomplete" | "for" | "href" | "id" | "name" | "novalidate" | "placeholder" | "type"]?: string | undefined;
} & {
	readonly children?: View.Input<M, unknown> | readonly View.Input<M, unknown>[];
	readonly class?: Html.ClassToken | readonly Html.ClassToken[];
	readonly disabled?: boolean;
	readonly key?: string;
	readonly value?: string;
	readonly part?: (builder: Html.H<M>[K]) => unknown;
};

export type Ui<M> = { readonly [K in Tag]: (props: PropsOf<M, K>) => JSX.Element };

export function jsxTags<M>(h: Html.H<M>): Ui<M> {
	const made = new Map<string, unknown>();
	return new Proxy({} as Ui<M>, {
		get: (_, tag: string) => {
			if (!made.has(tag)) {
				made.set(tag, (props: Record<string, unknown>) => draw((h as never)[tag], props));
			}
			return made.get(tag);
		},
	});
}

// biome-ignore lint: a prototype
function draw(start: any, { children, class: classes, part, ...props }: any) {
	let element = start;
	for (const [name, value] of Object.entries(props)) {
		if (name.startsWith("on")) {
			element = value === undefined ? element : element.on(name.slice(2), value);
		} else if (name === "key" || name === "value" || name === "disabled") {
			element = element[name](value);
		} else {
			element = element.attr(name, value);
		}
	}
	element = classes === undefined ? element : element.class(...[classes].flat());
	element = part === undefined ? element : part(element);
	return children === undefined ? element : element.children(...(Array.isArray(children) ? children : [children]));
}

export const jsx = (tag: (props: object) => unknown, props: object, key?: string) => tag(key === undefined ? props : { ...props, key });
export const jsxs = jsx;
export const jsxDEV = jsx;
export const Fragment = ({ children }: { readonly children?: unknown }) => [children].flat();

export namespace JSX {
	// One type for every expression: TypeScript has no way to say what an element inside still needs.
	export type Element = View.Element<never, never>;
	export type ElementType = (props: never) => unknown;
	export interface ElementChildrenAttribute {
		readonly children: unknown;
	}
	export interface IntrinsicAttributes {
		readonly key?: string;
	}
}
