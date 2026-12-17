# Wappalyzer webhooks for Adobe Marketo Engage

Use a trigger campaign to enrich a person when you receive a website, company name or email address. [webhooks.json](webhooks.json) contains three copyable webhook configurations. Marketo admins enter these individually.

1. Create the destination person fields from the mappings. Use string fields except for Wappalyzer Confidence (float) and Wappalyzer Disposable (boolean). Keep these separate from your original data.
2. In **Admin → Webhooks**, create a webhook for each action you need. Set the method to POST and both Request Token Encoding and Response Type to JSON. Copy the URL and template below. Use Insert Token to verify the field names in your instance.
3. In **Webhook Actions → Set Custom Header**, add `Content-Type` with `application/json` and `Authorization` with `Bearer sandbox_example`. For live use, restrict access to webhook settings and use a dedicated capped key. Keep keys out of URLs, person fields and shared templates.
4. Under **Response Mappings**, map the paths in [webhooks.json](webhooks.json) to your custom fields. Array indexes start at zero.
5. Use **Call Webhook** in a trigger campaign restricted to a test person. Require the input to be populated. Check the activity log and mapped values before broadening the audience. For batch selection, request a separate trigger campaign. Avoid triggering on fields written by the webhook.

## Identify website technologies

POST `https://api.wappalyzer.com/v3/lookups`

```json
{"targets":["{{lead.Website}}"],"sets":["company"]}
```

Use `store.example`. Expect `items[0].status` to be `ok` and the first technology to be Shopify. The first technology is only a sample of the stack. For targeting a specific product anywhere in the array, use a workflow that checks all entries. Clear old derived fields before a new check and require a fresh successful status to avoid stale matches.

## Find a candidate domain

POST `https://api.wappalyzer.com/v3/companies/resolve`

```json
{"name":"{{lead.Company}}"}
```

Use `Example Store`. Expect `match.host` to be `store.example`. If the match is null, leave the candidate empty. Review the confidence before using a domain.

## Verify an email address

POST `https://api.wappalyzer.com/v3/verify`

```json
{"emails":["{{lead.Email Address}}"]}
```

Use `sales@store.example`. Expect `items[0].status` to be `valid`. Keep unknown results separate. Email verification does not establish consent.

Live requests cost up to one credit per action here. Limit campaign qualification frequency and avoid automatic repeat calls. See [Marketo webhooks](https://experienceleague.adobe.com/en/docs/marketo-developer/marketo/webhooks/webhooks) and [response mappings](https://experienceleague.adobe.com/en/docs/marketo-developer/marketo/webhooks/response-mappings).
