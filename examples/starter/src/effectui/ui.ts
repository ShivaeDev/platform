import { cn } from "cn";
import type { Html } from "effect/ui/html";
import type { Validation, View } from "effect/ui";

const BUTTON =
	"group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 h-11 gap-1.5 px-4 text-sm sm:h-9 sm:px-3";
const VARIANTS = {
	default: "bg-primary text-primary-foreground hover:bg-primary/80",
	destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
	ghost: "hover:bg-muted hover:text-foreground dark:hover:bg-muted/50",
	outline: "border-border hover:bg-input/50 hover:text-foreground dark:bg-input/30",
};
export const buttonClass = (variant: keyof typeof VARIANTS = "default", more?: string) => cn(BUTTON, VARIANTS[variant], more);

export const INPUT =
	"h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground md:text-sm dark:bg-input/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40";

export const card = "flex flex-col gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm";
export const badge = "inline-flex h-5 w-fit items-center rounded-full bg-secondary px-2 py-0.5 text-[0.625rem] font-medium text-secondary-foreground";
export const page = "computer:max-w-none mx-auto w-full max-w-2xl px-4 py-12 sm:px-6";

export function textField<M>(
	h: Html.H<M>,
	options: {
		readonly attrs?: Readonly<Record<string, string>>;
		readonly field: Validation.Field<string>;
		readonly label: string;
		readonly name: string;
		readonly onInput: (value: string) => M;
	},
) {
	const id = h.id(options.name);
	const error = options.field._tag === "Invalid" ? options.field.errors[0] : undefined;
	return h.div.class("w-full space-y-2").children(
		h.label.class("block text-sm font-medium").attr("for", id).children(options.label),
		h.input
			.attrs({ ...options.attrs, "aria-describedby": error && `${id}-error`, "aria-invalid": `${error !== undefined}`, id })
			.class(INPUT)
			.value(options.field.value)
			.on("input", ({ value }) => options.onInput(value)),
		error
			&& h.p
				.attrs({ id: `${id}-error`, role: "alert" })
				.class("text-destructive text-sm")
				.children(error),
	);
}

export function labelled<M, N extends string>(
	h: Html.H<M>,
	form: {
		readonly error: (field: N) => string | undefined;
		readonly input: View.Part<"input", [field: N], never>;
		readonly label: View.Part<"label", [field: N], never>;
	},
	{ field, label, placeholder }: { readonly field: N; readonly label: string; readonly placeholder?: string },
) {
	const error = form.error(field);
	return h.div
		.class("w-full space-y-2")
		.children(
			form.label(h.label.class("block text-sm font-medium"), field).children(label),
			form.input(h.input.attrs({ placeholder }).class(INPUT), field),
			error && h.p.attr("role", "alert").class("text-destructive text-sm").children(error),
		);
}
