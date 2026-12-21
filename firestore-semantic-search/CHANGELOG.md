## Version 0.3.0

- **BREAKING** fix: replace the retired embedding models with `gemini-embedding-001`. The Gemini API option used `embedding-001` and the Vertex AI (formerly "PaLM") option used `textembedding-gecko@001`; both are retired, so embedding documents and queries failed. Both options now request 768-dimension `gemini-embedding-001` vectors, which fit the existing index, and normalize them to unit length as Google recommends for that size.
- **BREAKING** Vectors from `gemini-embedding-001` can't be compared with vectors from the old models. Existing installs using the Gemini API or Vertex AI option must delete their index and reinstall with backfill on so every document is embedded again. See "Updating from a version before 0.3.0" in POSTINSTALL. Universal Sentence Encoder installs are not affected.
- fix: `PALM_EMBEDDING_MODEL` is immutable, so its stored value stays `textembedding-gecko@001`; that value now selects `gemini-embedding-001`. The option and the embeddings method are relabelled.
- fix: documents are embedded as `RETRIEVAL_DOCUMENT` and queries as `RETRIEVAL_QUERY`. Before, backfilled documents were embedded as queries and newly created documents had no task type.
- fix: split Gemini API embedding requests into batches of 100. A backfill task sends up to 500 documents, which the API rejected.
- chore: update dependencies to fix npm audit advisories

## Version 0.2.2

- fix: stop logging the Google AI API key and Vertex AI access tokens. If you use Gemini embeddings, we recommend rotating your Google AI API key.
- chore: update dependencies to fix npm audit advisories, including a critical advisory in `tar`. `tar` still has high advisories that are only fixed in `tar` 8, which `@tensorflow/tfjs-node` doesn't support yet.

## Version 0.2.1

- chore: update dependencies to fix npm audit advisories

## Version 0.2.0

- **BREAKING** `fix(security)!`: enforce Firebase App Check (`enforceAppCheck: true`) and require a signed-in Firebase Auth user (`context.auth`) on `queryIndex` (with no parameter to disable enforcement). Apps without App Check or unauthenticated callers will receive `UNAUTHENTICATED`; ensure App Check and Firebase Auth sign-in are configured before upgrading.
- **BREAKING** `queryIndex` now rejects `neighbours` values of `0`, above `100`, or anything that is not an integer or digit-only string (`invalid-argument`). Values like `"abc"` or `true` previously fell back to the default of `10` and now fail.

## Version 0.1.11

docs: fix `sourceUrl` and `releaseNotesUrl` links in `extension.yaml`
docs: fix Vertex AI pricing link in PREINSTALL.md

## Version 0.1.10

chore: bump runtime to Node.js 22
chore: run npm audit fix
chore: update and audit packages

## Version 0.1.9

fix - update asia-southeast (Singapore) location value

fix - bump to nodejs20 runtime in functions and run npm audit fix

## Version 0.1.8

docs - updates to POSTINSTALL

## Version 0.1.7

fixed - correct apiEndpoint

fixed - updated regex validation for collection paths (#133)

feature - switch PaLM provider (#120)

feature - added shard & machine configuration for creating an index (#108)

fixed - delete backfilling bucket if it exists

fixed - validation regex for `fields` (#47)

## Version 0.1.6

- Feat switch PaLM provider
- Feat added shard and machine configuration for creating an index

## Version 0.1.5

- Fixed CHANGELOG to reflect current state of extension.
- Fixed an issue with `queryIndex` where it didn't accept a list as documented.
- Fixed an issue when uninstalling the extension and installing again where it complains about the Firestore metdata collection already existing.
- Fixed an issue when uninstalling the extension and installing again with a different location.

## Version 0.1.4

- Updated PREINSTALL to include link Google Cloud docs on undeploying indexes.
- Documented model limits better in POSTINSTALL.

## Version 0.1.3

Updated the validation for the `Fields` parameter to allow more Firestore field names format.

## Version 0.1.2

Add warning about waitlist.

## Version 0.1.1

Fixed a bug where disabling backfill still tries to process images prior to extension installation.

## Version 0.1.0

Initial release of the firestore-semantic-search extension.
