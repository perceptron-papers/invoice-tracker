# Invoice tracker

A minimal invoice tracker: record invoices, compute overdue on every read from the due date versus the database current date, and write one alert row per invoice that slips past its due date.

The code behind the Perceptron Papers paper [Invoice tracker](https://perceptronpapers.com/posts/invoice-tracker), published here automatically when an editor approved the submission. What is in this repo is the validated tree from the submitted archive, not the raw archive: the exact files the desk's validation extracted, scanned and hashed.

- Article: https://perceptronpapers.com/posts/invoice-tracker
- Runs on: floo
- Perceptron submission 7e5b146c-6d50-4a8a-aa82-ea7ce552687f (marker line: repo publishing checks for it, do not remove)

## Validation

Archive invoice-tracker.zip, sha256 57373d9aa674c19d..., validated 2026-12-07T07:26:59.599Z. 13 files in the validated tree.

- extract: passed. 13 files extracted under the size and path guards; 0 entries excluded.
- secret scan: passed. No known secret patterns or secret-bearing filenames in the extracted files.
- structure: passed. package.json found (perceptron-invoice-tracker); scripts: build, dev, migrate, scan, start.
- build smoke: skipped. Submitted code is never executed in the web service. Install, build and run checks belong to a sandbox runner, which is not wired in yet.

## Run it

This is a Node project. Install its dependencies, then use its declared scripts: `npm run build`, `npm run dev`, `npm run migrate`, `npm run scan`, `npm run start`.
