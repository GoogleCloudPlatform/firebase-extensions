## Version 0.1.3

chore: update dependencies to fix npm audit advisories

## Version 0.1.2

fix: enqueue only the validated `timestamp` field in `onHttpRunRestoration` (avoiding oversized or malformed Cloud Tasks payloads), remove unused env fallbacks, and repeat `RESTORE_SA` in `POSTINSTALL.md` step 3.

## Version 0.1.1

chore: update dependencies to fix npm audit advisories

## Version 0.1.0

fix(security): require Google OIDC ID token authentication and principal allowlist authorization (`AUTHORIZED_RESTORE_PRINCIPALS`) on `onHttpRunRestoration`. Upgrading users must configure `AUTHORIZED_RESTORE_PRINCIPALS` and remove `allUsers` from `roles/cloudfunctions.invoker` on `onHttpRunRestoration` (see `POSTINSTALL.md`).

## Version 0.0.13

docs: fix `sourceUrl` and `releaseNotesUrl` links in `extension.yaml`

## Version 0.0.12

chore: complete runtime migration to Node.js 22

## Version 0.0.11

chore: bump runtime to Node.js 22
chore: npm run audit

## Version 0.0.10

chore: bump dependencies to fix vulnerabilities

## Version 0.0.9

chore: bump dependencies

## Version 0.0.8

chore: update and audit packages

## Version 0.0.7

fixed: bump to nodejs20 runtime in functions and run npm audit fix

fixed: support new default bucket suffix

## Version 0.0.6

fixed - deployment, documentation and scripting updates

## Version 0.0.5

docs: fix POSTINSTALL instruction scripts, improve backup instance id param and regexes

## Version 0.0.4

docs: update PREINSTALL, display name, and icon.

refactor: removed legacy code

## Version 0.0.3

docs: Add author and contributors field, add license headers

## Version 0.0.2

docs: Add to the PREINSTALL.md and generate README.md

## Version 0.0.1

Initial release of the firestore-incremental-capture extension.
