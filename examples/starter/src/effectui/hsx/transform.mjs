// @ts-nocheck
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parseSync } = require(process.env.OXC ?? "oxc-parser");
const METHODS = new Set(["checked", "class", "disabled", "id", "key", "onMount", "open", "ref", "selected", "style", "value"]);

export function transform(content) {
	const { errors, program } = parseSync("file.tsx", content);
	const segments = [];
	let text = "";
	const say = (words) => {
		text += words;
	};
	const copy = (start, end) => {
		if (end > start) {
			segments.push([text.length, end - start, start, end - start, 0]);
			text += content.slice(start, end);
		}
	};
	// Copies a stretch of the file and rewrites the outermost elements in it.
	function rewrite(node, start, end) {
		let from = start;
		for (const element of outermost(node)) {
			copy(from, element.start);
			write(element);
			from = element.end;
		}
		copy(from, end);
	}
	function value(attribute) {
		if (attribute.value === null) {
			say("true");
		} else if (attribute.value.type === "JSXExpressionContainer") {
			const { expression } = attribute.value;
			rewrite(expression, expression.start, expression.end);
		} else {
			copy(attribute.value.start, attribute.value.end);
		}
	}
	function children(nodes) {
		for (const node of nodes) {
			if (node.type === "JSXText") {
				const words = node.value.replace(/\s*\n\s*/g, " ").trim();
				if (words !== "") {
					say(`${JSON.stringify(words)}, `);
				}
			} else if (node.type === "JSXExpressionContainer") {
				if (node.expression.type !== "JSXEmptyExpression") {
					rewrite(node.expression, node.expression.start, node.expression.end);
					say(", ");
				}
			} else {
				write(node);
				say(", ");
			}
		}
	}
	function write(element) {
		if (element.type === "JSXFragment") {
			say("[");
			children(element.children);
			return say("]");
		}
		const { attributes, name } = element.openingElement;
		const last = name.type === "JSXMemberExpression" ? name.property.name : name.name;
		return /^[A-Z]/.test(last) ? component(element, name, attributes) : tag(element, name, attributes);
	}
	function component(element, name, attributes) {
		copy(name.start, name.end);
		say("(h, { ");
		const own = (attribute) => ["key", "onEmit", "onFailure"].includes(attribute.name.name);
		const put = (list) => {
			for (const attribute of list) {
				copy(attribute.name.start, attribute.name.end);
				say(": ");
				value(attribute);
				say(", ");
			}
		};
		put(attributes.filter(own));
		const props = attributes.filter((attribute) => !own(attribute));
		if (props.length > 0) {
			say("props: { ");
			put(props);
			say("}, ");
		}
		const view = element.children.find((child) => child.type === "JSXExpressionContainer");
		if (view !== undefined) {
			say("view: ");
			rewrite(view.expression, view.expression.start, view.expression.end);
		}
		say(" })");
	}
	function tag(element, name, attributes) {
		const named = (wanted) => attributes.find((attribute) => attribute.name.name === wanted);
		const as = named("as");
		if (as === undefined) {
			copy(name.start, name.end);
		} else {
			copy(name.start, name.end);
			say("(");
			value(as);
		}
		for (const attribute of attributes) {
			const called = attribute.name.name;
			if (called === "as" || called === "with") {
				continue;
			}
			const { start, end } = attribute.name;
			if (METHODS.has(called)) {
				say(".");
				copy(start, end);
				say("(");
			} else if (/^on[a-z]/.test(called)) {
				say('.on("');
				copy(start + 2, end);
				say('", ');
			} else {
				say('.attr("');
				copy(start, end);
				say('", ');
			}
			value(attribute);
			say(")");
		}
		if (as !== undefined) {
			if (named("with") !== undefined) {
				say(", ");
				value(named("with"));
			}
			say(")");
		}
		if (element.children.some((child) => child.type !== "JSXText" || child.value.trim() !== "")) {
			say(".children(");
			children(element.children);
			say(")");
		}
	}
	rewrite(program, 0, content.length);
	return { errors, segments, text };
}

function outermost(node, found = []) {
	if (node === null || typeof node !== "object") {
		return found;
	}
	if (node.type === "JSXElement" || node.type === "JSXFragment") {
		found.push(node);
		return found;
	}
	for (const child of Array.isArray(node) ? node : Object.values(node)) {
		outermost(child, found);
	}
	return Array.isArray(node) ? found : found.sort((a, b) => a.start - b.start);
}
