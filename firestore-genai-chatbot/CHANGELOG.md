## Version 0.1.3

- chore: update dependencies to fix npm audit advisories

## Version 0.1.2

- fix: default `MODEL` to `gemini-3.8-flash`. Vertex AI blocks `gemini-3.6-flash` for new and inactive projects from 19 November 2026 and shuts it down on 28 January 2027, so the old default already fails on Vertex AI for many projects.
- fix: replace a retired `MODEL` with a current one at startup and log a warning, because updating the extension keeps the stored value. `gemini-pro`, `gemini-pro-vision`, `gemini-1.0-pro*`, `gemini-1.5-pro*`, `gemini-1.5-flash*`, `gemini-2.0-flash*`, `gemini-2.0-pro*`, `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-exp-MMDD` and `gemini-3-pro-preview` use `gemini-3.8-flash`; their `flash-lite` and `flash-8b` variants use `gemini-3.5-flash-lite`. A `-00N` version suffix and a `models/`, `googleai/` or `vertexai/` prefix are ignored, and dated `gemini-2.5-*-preview-MM-DD` and `gemini-2.5-*-exp-MM-DD` ids are also replaced. On Vertex AI only, `gemini-3.6-flash` also uses `gemini-3.8-flash`; Google AI still serves it.
- fix: when a model is replaced on Vertex AI and the location is a single region, use `us` for `us-*` regions, `eu` for `europe-*` regions and `global` otherwise. The replacement models are only served from the `global`, `us` and `eu` endpoints. The `eu` endpoint covers EU member states only, so London (`europe-west2`) and Zurich (`europe-west6`) also move to `eu`, and other non-US, non-EU regions move to `global`.
- docs: list `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-4-carbon` and `gemini-4-neon` as example models.
- chore: update dependencies to fix npm audit advisories

## Version 0.1.1

- docs: fix `sourceUrl` and `releaseNotesUrl` links in `extension.yaml`
- chore: update dependencies to fix npm audit advisories

## Version 0.1.0

- feat: default to Gemini 3.6 Flash; Genkit accepts current Gemini 3.x ids without throwing `Model not found.` Gemini 2.5 models retire in October 2026. Existing installs keep their stored `MODEL` and `VERTEX_AI_MODEL_LOCATION` values until reconfigured; move to a Gemini 3.x model and the `global` location before the retirement.
- feat: default `VERTEX_AI_MODEL_LOCATION` to `global`, and add the `us` and `eu` multi-region locations. Gemini 3.x is only served from the Vertex AI `global`, `us` and `eu` endpoints, so the previous "same as Cloud Functions location" default would fail for the new default model.
- chore: bump `genkit`, `@genkit-ai/google-genai` and `@genkit-ai/firebase` to 1.42, which routes the `us` and `eu` locations to their multi-region endpoints.
- docs: note that Gemini 3.x deprecates `TEMPERATURE`, `TOP_P` and `TOP_K`; custom values are ignored. They still apply to Gemini 2.5 models.
- fix: the legacy Vertex AI client, used when `CANDIDATE_COUNT` is above one, now reaches the `global`, `us` and `eu` endpoints. It builds `<location>-aiplatform.googleapis.com`, which does not serve those locations.
- fix: the legacy Vertex AI client skips candidates that finished for `SAFETY` or `RECITATION`. A response whose only candidates are blocked now ends in an ERROR status instead of storing their partial text.
- fix: the legacy clients skip thought parts when reading candidates instead of assuming `parts[0]`, so thinking models no longer store a thought summary or crash on a thought-only candidate. The `status.error` text for a blocked prompt or candidate now names the block or finish reason.
- fix: add a loose `validationRegex` to `MODEL` so a mistyped id is rejected at install time rather than failing on every write.
- refactor: one shared predicate decides both which client serves a request and whether the `candidates` field is written, so the two cannot drift.

## Version 0.0.19

- chore: bump Cloud Functions runtime to Node.js 22
- chore: run npm audit fix

## Version 0.0.18

- chore: updated default model to Gemini 2.5 Flash, due to upcoming discontinuation of Gemini 2.0 Flash

- feat: Allow configuring Vertex AI API location independently from Cloud Functions location

- chore: update and audit packages

- chore: remove flaky assertions from emulator tests

## Version 0.0.17

- feat: Add support for Gemini 3 Pro Preview

## Version 0.0.16

- feat: add support for Gemini 2.5 Flash Lite

## Version 0.0.15

- feat: Add support for Gemini 2.5 models

- chore: update and audit packages

- chore: ensure consistent naming convention for Genkit Monitoring

## Version 0.0.14

- feat: improve extension logging

- feat: add Genkit monitoring

## Version 0.0.13

- feat: support Gemini Flash Lite Preview on Vertex AI

## Version 0.0.12

- feat: support Gemini 2.0 models

- feat: use nodejs20 runtime and run npm audit fix

- chore: bump genkit version

- fix: change sort order for correct default behavior

## Version 0.0.11

- refactor: use Firebase Genkit SDK to access Gemini API

- fix: update default Gemini models

## Version 0.0.10

- Add docs on regional support for Gemini APIs

- Fixed: dependency vulnerabilties and SDK bumps

## Version 0.0.9

- fix typo in documentation

## Version 0.0.8

- Update documentation

## Version 0.0.7

- Update documentation
- Update extensions display name

## Version 0.0.6

- Make model a string param, to allow for future changes to model names.

- Add maxOutputTokens parameter

- Update documentation

- Add safety threshold params

## Version 0.0.5

- Add Vertex AI provider

## Version 0.0.4

- Fix context parameter

## Version 0.0.3

- Update docs to describe provider param correctly

## Version 0.0.2

- Update the display name of the extension to `Chatbot with Gemini`.

## Version 0.0.1

Initial release of the firestore-genai-chatbot extension.
