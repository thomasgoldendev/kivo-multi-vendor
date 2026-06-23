# n8n workflows

These JSON files are imported into n8n at deploy time (the `n8n-init` step in
[../docker-compose.yml](../docker-compose.yml)). The deploy job runs `envsubst`
over each file with an allow-list of `${...}` placeholders
(`GEMINI_API_KEY`, `GROQ_API_KEY`, `DB_NAME`, `DB_PASSWORD`,
`N8N_WEBHOOK_SECRET`); n8n expressions like `$json` and `$('Webhook')` are left
untouched. See the substitution step in
[../.github/workflows/deploy.yml](../.github/workflows/deploy.yml).

| Workflow | Webhook path | Purpose |
| --- | --- | --- |
| `Cheebo DB Chat.json` | `cheebo-ai-chat` | Natural-language database assistant (Gemini/Groq + MySQL tool). |
| `Products_Stores verification.json` | `cheebo-ai-verify` | AI content moderation; calls back `PATCH /:type/:id/ai-review`. |
| `cheebo-store-redesign.json` | `cheebo-store-redesign` | AI storefront redesign. |
| `Product embedding.json` | `cheebo-embed` | Generates a product embedding and stores it. |

## Product embedding (`cheebo-embed`)

Flow: **Webhook → Build Text → Gemini Embed → Build Payload → Write Embedding**.

- The backend fires this webhook when a product is **approved** and when its
  `name` / `description` / `tags` change (`ProductService.submitForEmbedding`,
  via `N8N_EMBED_WEBHOOK_URL`).
- **Gemini Embed** calls `gemini-embedding-001:embedContent` (`x-goog-api-key:
  ${GEMINI_API_KEY}`) with `outputDimensionality: 768`.
- **Write Embedding** sends `PATCH http://backend:3000/product/:id/embedding`
  with `x-api-key: ${N8N_WEBHOOK_SECRET}` and the 768-float vector.
- Verify the exact embedding model id / request shape in Google AI Studio
  before relying on it in production.

### Backfilling existing products

The webhook only covers products approved/edited after it is live. To embed the
existing approved catalog (idempotent — skips products that already have a
vector):

```bash
# from backend/
npm run backfill:embeddings -- --dry-run   # count only, no calls
npm run backfill:embeddings                # fire the webhooks, throttled
```

Throttle between calls with `EMBED_BACKFILL_DELAY_MS` (default 1500 ms) to stay
within the Gemini free-tier rate limit. Requires `N8N_EMBED_WEBHOOK_URL` and
`N8N_WEBHOOK_SECRET` in the environment.
