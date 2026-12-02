# Vendored files

Nothing here is fetched at build or run time. Each file is pinned by its SHA-256.

| File | SHA-256 | Origin |
| --- | --- | --- |
| `nsc-schema-validate.mjs` | `839416d04c767e8c01e232e3def2f99b77274865bea7e14fa8b69aee48ccab7e` | Generated on 2026-12-02 from `schema/nsc-v1.0-draft.3.schema.json` with Ajv 8.20.0 (`ajv/dist/2020`, standalone code, `allErrors: true`, `strict: false`), bundled into one ES module with esbuild 0.24.0. MIT-licensed generator output. |
| `sha256.mjs` | `0164567a23b7235bd8aca33dca9681be4a4913345da9a2b103887b9be8b3d9d4` | Copied unchanged from Skreen5hot/BIBS `src/sha256.mjs` at commit f5d5521. |

The schema text itself, `schema/nsc-v1.0-draft.3.schema.json`, has file SHA-256 `49444555bfb3fc186bf19247a08edd9a91c81465becc79b14900da0ef498846a`. Its canonical-form digest, the `schemaSha256` of reports, is `59ff1b52a884a9f35e9b2e0bd73981f8ee079c5fea2cb05c3a74daad3d25663b`.

## Formats

The schema uses three string formats. They are compiled in as regular expressions, so no format library is bundled.

| Format | Check |
| --- | --- |
| `date-time` | RFC 3339 shape with range-checked month, day, hour, minute, second and offset. It does not check that the day exists in the month. |
| `uri-reference` | No white space, control characters, or characters RFC 3986 excludes. It is a character-level check, not a full URI parse. |
| `json-pointer` | RFC 6901 grammar. |

## Regenerating

Regenerate only when the schema changes. The schema digest in the spec, this file's digest above, and the report's `schemaVersion` must change together.
