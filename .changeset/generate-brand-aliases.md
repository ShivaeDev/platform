---
"@shivaedev/build": patch
---

### Fixed

- `generate` carries the application's own alias of a brand, such as `type Price = { cents: number } & Brand.Brand<"Price">`, as the exported schema whose `Type` it is assignable to and from, such as `Schema.Struct({ cents: Schema.Number }).pipe(Schema.brand("Price"))`. Before, it refused such an alias with "export one schema for the brand Price", though that schema was exported. An alias whose fields differ is still refused with the brand's name, and two equivalent exported schemas are still refused with both names.
