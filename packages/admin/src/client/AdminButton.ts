import { type ComponentProps, createElement } from "react";

export function AdminButton({ className = "bg-card hover:bg-muted", ...props }: ComponentProps<"button">) {
	return createElement("button", {
		className: `${className} inline-flex min-h-10 max-w-full items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium wrap-anywhere disabled:opacity-50 sm:min-h-9`,
		type: "button",
		...props,
	});
}
