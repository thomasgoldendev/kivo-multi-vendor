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
