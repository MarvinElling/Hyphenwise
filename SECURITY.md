# Security and privacy

Hyphenwise 0.1.0-rc.3 is intended for private testing with synthetic documents. Security fixes are prepared against the current source snapshot.

## Report privately

Do not open a public issue with details of a security vulnerability. Use **Security → Report a vulnerability** on the repository if the owner has enabled private reporting. If unavailable, contact the owner of your test deployment directly in an existing private channel. The public listing needs a verified confidential contact before launch.

Include the app version, browser, document mode, language and steps with made-up text. Exclude credentials, OAuth links, file IDs, revision IDs, real text, screenshots containing user data and PDF files. Never grant a reporter access to a user's document.

## Protection model

- Only a private working copy with a server-issued receipt, matching Drive properties and edit access is eligible for writing. The app creates copies in My Drive, requests no public sharing and never syncs back to the original.
- Each mutation uses a document lock and a Docs batch with a required revision. Keep a working copy private and stop editing until complete. A Docs revision and a Drive permission check are separate operations. Sharing during a call can invalidate an earlier check.
- Journal entries and named ranges identify the app's own hyphens. Reopening after an unverified write can require a new copy. No automatic replay is performed. A separate verified PDF must match the browser checksum and the fresh Drive file metadata.
- The sidebar processes word and layout data locally after Google supplies the document and PDF. No project analytics, remote language service or external code loader is included. The test report is disabled in the general candidate. A protection list is held in the current panel.
- Google stores documents and any explicitly saved PDFs. Apps Script retains copy IDs, checksums and job identifiers per account. A document holds its run journal until successful removal. Use **Privacy and data → Permanently unlink this copy** on a clean private copy before deleting it. **Manage other copy records** removes up to 25 eligible records after explicit confirmation, even for files already deleted. This relies on the last state confirmed by the add-on. The open copy, active and uncertain records stay protected. There is no automatic expiry. The operator needs a retention policy and a deletion process for the remaining inaccessible records before launch.

## Incident response

Stop distribution of the affected version. Do not retry unknown writes. Preserve the affected copy privately, compare its revision and direct the user to the original. Revoke the add-on through [Google Account connections](https://myaccount.google.com/connections) if compromise is suspected. Restore the last tested deployment only after verifying that its journal format and scopes remain compatible. Disabling the add-on does not delete copies or PDFs.
