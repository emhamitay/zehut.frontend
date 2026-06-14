> This file tracks items deferred during development. Do NOT do these now — only before the first production deploy with real user data.

---

## OpenRouter / AI Provider — Before Production

- [ ] Switch from free-tier model (DeepSeek free) to a paid model on OpenRouter.
- [ ] Choose a model from OpenRouter's Zero Data Retention (ZDR) compliant list — confirm via OpenRouter docs at https://openrouter.ai/docs/guides/features/zdr
- [ ] Enforce ZDR on every extraction API call by adding `zdr: true` to the request payload (per-request enforcement, most reliable).
- [ ] Additionally enable account-wide privacy setting: opt out of routing to providers that train on data, for BOTH free and paid models, in OpenRouter account privacy settings.
- [ ] Re-verify the chosen model's ZDR status close to launch — OpenRouter's provider policy list can change.
- [ ] Update the single AI-provider abstraction function (per project convention: one function, one place to change) to include the `zdr: true` parameter and the new model name.
- [ ] Test that real PII (name, teudat zehut, phone) is only ever sent to the model AFTER this switch is made — never to free-tier models.
