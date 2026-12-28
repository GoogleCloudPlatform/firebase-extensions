## Version 1.2.3

- chore: update dependencies to fix npm audit advisories

## Version 1.2.2

- fix: default to Gemini 3.8 Flash. The previous default, Gemini 3.6 Flash, no longer works on Vertex AI, so existing Vertex AI installs set to `gemini-3.6-flash` now use `gemini-3.8-flash` automatically. Google AI still serves Gemini 3.6 Flash, so Google AI installs keep it; reconfigure to `gemini-3.8-flash` or another current model before it retires.
- fix: installs still set to a retired Gemini model (Gemini 1.0, 1.5 and 2.0 models, `gemini-pro`, `gemini-pro-vision` and `gemini-3-pro-preview`, including pinned, `-latest`, `-preview` and `-exp` ids such as `gemini-1.5-flash-002` or `gemini-2.0-flash-exp`) now use its replacement automatically, and log a warning: `gemini-3.5-flash-lite` for Flash Lite models, `gemini-3.8-flash` for the rest. Gemini 2.5 models are only replaced on Google AI, which no longer serves them to new users; Vertex AI installs keep them.
- fix: when a model is replaced on Vertex AI and the Vertex AI location is a single region, use `us` for `us-*` regions, `eu` for `europe-*` regions and `global` otherwise. The replacement models are only served from the `global`, `us` and `eu` endpoints. This can change where prompts and images are processed: if you picked a region for data residency, reconfigure the extension to choose a model and location that suit you.
- docs: list current models (Gemini 3.8 Flash, Gemini 4 Carbon, Gemini 4 Neon and Gemini 3.5 Flash Lite), all of which accept image prompts, and drop references to retired models.

## Version 1.2.1

- chore: update dependencies to fix npm audit advisories

## Version 1.2.0

- fix(security): restrict `gs://` image reads to allowed Cloud Storage buckets and reduce IAM role from `storage.objectAdmin` to `storage.objectViewer`. Installs reading images from a non-default bucket must now set `ALLOWED_STORAGE_BUCKETS`.
- feat: add optional `ALLOWED_STORAGE_BUCKETS` parameter to allow reading images from custom or additional Cloud Storage buckets (defaults to `{PROJECT_ID}.appspot.com` and `{PROJECT_ID}.firebasestorage.app` when unset).

## Version 1.1.1

- docs: fix `sourceUrl` and `releaseNotesUrl` links in `extension.yaml`

## Version 1.1.0

- feat: default to Gemini 3.6 Flash; Genkit accepts current Gemini 3.x ids without falling back to the legacy clients. Gemini 2.5 models retire in October 2026. Existing installs keep their stored `MODEL` and `VERTEX_AI_PROVIDER_LOCATION` values until reconfigured; move to a Gemini 3.x model and the `global` location before the retirement.
- change: model ids outside the old allowlist (preview, dated, experimental and tuned ids) are now served by Genkit instead of the legacy SDK clients. Genkit applies `TEMPERATURE`, `TOP_P`, `TOP_K` and the safety thresholds on every request, which the legacy clients did not, so outputs and blocking can differ for those installs.
- feat: default `VERTEX_AI_PROVIDER_LOCATION` to `global`, and add the `us` and `eu` multi-region locations. Gemini 3.x is only served from the Vertex AI `global`, `us` and `eu` endpoints, so the previous "same as Cloud Functions location" default would fail for the new default model.
- chore: bump `genkit`, `@genkit-ai/google-genai` and `@genkit-ai/firebase` to 1.42, which routes the `us` and `eu` locations to their multi-region endpoints.
- docs: note that Gemini 3.x deprecates `TEMPERATURE`, `TOP_P` and `TOP_K`; custom values are ignored. They still apply to Gemini 2.5 models.
- fix: per-call `safetySettings` from the callable are merged into the Genkit generate config instead of being silently dropped.
- fix: add a loose `validationRegex` to `MODEL` so a mistyped id is rejected at install time rather than failing on every write.
- refactor: drop the `pro-vision` routing special case. The model is retired, so diverting it to a legacy SDK cannot help; unknown ids are now rejected by the API like everywhere else in this extension.

## Version 1.0.7

- feat: add optional Genkit Monitoring support with `ENABLE_GENKIT_MONITORING` parameter. Monitoring roles must be manually granted to the extension's service account — see post-installation docs for instructions.

## Version 1.0.6

- chore: bump runtime to Node.js 22
chore: run npm audit fix

## Version 1.0.5

- chore: fix audit

## Version 1.0.4

- chore: updated default model to Gemini 2.5 Flash, due to upcoming discontinuation of Gemini 2.0 Flash

- feat: Allow configuring Vertex AI API location independently from Cloud Functions location

- fix: Ensure vertex_ai.ts client uses the configured Vertex AI location

- chore: bump dependencies

## Version 1.0.3

- feat: Add support for Gemini 3 preview models

- feat: Add support for Gemini 2.5 models (Flash Lite, Flash, and Pro)

- fix: remove deprecated Gemini models (Gemini 1.0 Pro, Gemini 2.0 Flash Experimental, Gemini 2.0 Pro Experimental, Gemini 2.0 Flash Lite Preview)

- chore: clean up tests

## Version 1.0.2

- fix: bump to nodejs20 runtime in functions and run npm audit fix

- feat: add support for Gemini 2.0 generation models

## Version 1.0.1

- refactor: add Genkit SDK dependency

- fix - update default Gemini models

## Version 1.0.0

- **Breaking**: made whether IMAGE_FIELDS parameter is defined determine whether the extension calls Gemini with an image.

- Fixed: update dependencies to latest versions, fixes critical protobufjs dependency vulnerability

chore - remove TODO security comment in code

## Version 0.0.9

- feature: Add callable function

- Add docs on regional support for Gemini APIs

## Version 0.0.8

- fix typo in documentation

## Version 0.0.7

- Update documentation

- remove VARIABLE_FIELDS as a parameter

## Version 0.0.6

- Fixing a build issue

## Version 0.0.5

- Update documentation
- Update extensions display name

## Version 0.0.4

- Make model a string param, to allow for future changes to model names.

- Update documentation

- Add safety threshold params

## Version 0.0.3

- Add Vertex AI provider

- Add image compression for large image files

## Version 0.0.2

- Update docs to describe provider param correctly

## Version 0.0.1

Initial release of the firestore-multimodal-genai extension.
