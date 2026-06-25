# n8n workflows

These JSON files are imported into n8n at deploy time (the `n8n-init` step in
[../docker-compose.yml](../docker-compose.yml)). The deploy job runs `envsubst`
over each file with an allow-list of `${...}` placeholders
(`GEMINI_API_KEY`, `GROQ_API_KEY`, `DB_NAME`, `DB_PASSWORD`,
`N8N_WEBHOOK_SECRET`); n8n expressions like `$json` and `$('Webhook')` are left
untouched. See the substitution step in
[../.github/workflows/deploy.yml](../.github/workflows/deploy.yml).

`n8n import:workflow` upserts **by `id`**, so every file here must carry a
stable top-level `"id"`. A file without one gets a fresh random id on each
deploy and is re-imported as a brand-new duplicate (and duplicates that share a
webhook path block each other from activating). The init step also runs
`n8n update:workflow --all --active=true`, so a workflow with `"active": true`
self-publishes on deploy with no manual toggle.

> One-time cleanup: if earlier deploys already created duplicates in the live
> `n8n_data` volume, delete the stale copies in the n8n UI once (or reset the
> volume). The stable ids prevent any new duplicates from then on.

| Workflow | Webhook path | Purpose |
| --- | --- | --- |
| `Cheebo DB Chat.json` | `cheebo-ai-chat` | Natural-language database assistant (Gemini/Groq + MySQL tool). |
| `Products_Stores verification.json` | `cheebo-ai-verify` | AI content moderation; calls back `PATCH /:type/:id/ai-review`. |
| `cheebo-store-redesign.json` | `cheebo-store-redesign` | AI storefront redesign. |
| `Product suggestions.json` | `cheebo-suggest` | Live product suggestions (Gemini/Groq + read-only MySQL tool + structured output). |

## Product suggestions (`cheebo-suggest`)

Flow: **Webhook → Suggest (AI + read-only MySQL tool + Structured Output Parser) → Respond**.

- The backend POSTs the viewed product (`{ id, name, description, category,
  tags, price }`) to this webhook (header auth, `x-api-key`) on each product
  view and reads back suggested ids.
- The AI node reasons over the catalog (name/description, not just tags) and
  returns ids through a **Structured Output Parser** enforcing
  `{ betterDeal: number | null, alternatives: number[] }`.
- SQL is **SELECT-only** (the tool prompt and system prompt both forbid writes);
  only eligible products are considered (`AVAILABLE`, not banned, `APPROVED`,
  `stock > 0`).
- The backend validates every returned id (eligible + better-deal genuinely
  cheaper) before serving, and falls back to a deterministic Prisma query on
  any error/timeout/empty/malformed response — so the section is never empty.
