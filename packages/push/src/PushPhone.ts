interface Part {
	readonly looks?: Readonly<Record<string, { readonly pictures: Readonly<Record<string, string>> }>>;
	readonly sounds?: Readonly<Record<string, string>>;
}

// The app's own declaration of its phone apps, of which push reads what the installed half draws and plays.
export interface PushPhone {
	readonly parts?: { readonly push?: Part };
}

type PartOf<TPhone> = TPhone extends { readonly parts?: infer TParts }
	? NonNullable<TParts> extends { readonly push: infer TPush }
		? TPush
		: never
	: never;

type Looks<TPhone> = PartOf<TPhone> extends { readonly looks: infer TLooks } ? TLooks : Record<never, never>;

// One look with one of its own pictures.
export type LookOf<TPhone> = {
	[TName in keyof Looks<TPhone> & string]: {
		readonly name: TName;
		readonly picture: Looks<TPhone>[TName] extends { readonly pictures: infer TPictures } ? keyof TPictures & string : never;
	};
}[keyof Looks<TPhone> & string];

export type SoundOf<TPhone> = PartOf<TPhone> extends { readonly sounds: infer TSounds } ? keyof TSounds & string : never;
