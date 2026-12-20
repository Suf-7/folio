# Folio

Folio is a lightweight collaborative document editor inspired by Google Docs. Teams can create drafts, format them in the browser, import a file, and share a document with another user.

**Live demo:** [https://assessment-1-brown.vercel.app](https://assessment-1-brown.vercel.app)

**Source:** [https://github.com/Suf-7/folio](https://github.com/Suf-7/folio)

## What you can do

- Create, rename, edit, save, and reopen documents
- Format text with bold, italic, underline, headings, and lists
- Import a `.txt`, `.md`, or `.docx` file as a new editable document
- Share a document as viewer or editor
- See owned documents separately from documents shared with you
- Create a new account, then sign in with that email and password

Unsupported file types are rejected in the UI. Uploads must be 2 MB or smaller.

## Demo accounts

| Name | Email | Password |
| --- | --- | --- |
| Avery Chen | avery.chen@ajaia.test | folio-demo |
| Jordan Lee | jordan.lee@ajaia.test | folio-demo |
| Sam Rivera | sam.rivera@ajaia.test | folio-demo |

Avery owns **Q1 planning notes** and has already shared it with Jordan as an editor. Jordan owns **Editor critique** and has shared it with Avery as a viewer. Sam starts with no shared documents, which makes it easy to try a fresh share.

You can also open `/signup` to create a new account. New accounts start with an empty workspace and can be shared with by email.

Sample import files live in `public/samples/`.

## Local setup

Requirements: Node.js 22.13 or newer. Local persistence uses Node's built-in SQLite module.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful commands:

```bash
npm test
npm run build
npm start
```

Local data is stored in `data/folio.db`. Delete that file to reset the seeded workspace.

## Environment

| Variable | Purpose |
| --- | --- |
| `SESSION_SECRET` | Signs login cookies. Set a long random value in production. |
| `DATABASE_URL` | Optional Postgres URL. If omitted, Folio uses local SQLite. |
| `FOLIO_DB_PATH` | Optional SQLite path, used mainly by tests. |

## Tests

`npm test` runs unit and persistence tests for access rules, account registration, validation, file import, and sharing.

## Deployment

The live demo is deployed on Vercel and stores data in Postgres.

To deploy another copy:

1. Provision Postgres and set `DATABASE_URL`.
2. Set `SESSION_SECRET`.
3. Deploy the Next.js app.

If `DATABASE_URL` is not set, the production server falls back to SQLite. That is fine for a persistent Node host, but not for serverless platforms with an ephemeral disk.

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for priorities, tradeoffs, and the sharing model.
