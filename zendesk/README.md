# Wappalyzer for Zendesk Support

Look up website technologies from a ticket sidebar. This is a private Zendesk app for an administrator to install. It runs only when an agent clicks **Look up technologies**. It never updates a ticket.

1. Download [wappalyzer-zendesk.zip](https://github.com/wappalyzer/automation-templates/releases/download/crm-v1.0.0/wappalyzer-zendesk.zip). In a test Zendesk tenant that supports private apps, open **Admin Center → Apps and integrations → Zendesk Support apps → Upload private app**. Upload the ZIP.
2. Enter `sandbox_example` as the Wappalyzer API key without a Bearer prefix. Zendesk stores the key as a secure header setting. Limit access to the intended agents.
3. Open a test ticket and enter `store.example`. Confirm that Shopify appears. Try `empty.example` for a successful lookup without technologies. Check an unrecognized sample domain for the unavailable state.
4. For live sites, replace the sample value with a [dedicated API key](https://workspace.wappalyzer.com/settings/api-keys) with a monthly cap. Each click can spend one credit.

The app suggests the domain of the requester’s email locally. Confirm the website before submitting. The lookup sends just the normalized website domain to Wappalyzer, with no ticket text, requester name, email address or URL path. A domain may identify a customer. Follow your organization’s data handling rules.

To build from source, run `cd zendesk/app && zip -r ../wappalyzer-zendesk.zip manifest.json assets translations`. Run `zcli apps:validate .` from the app directory with an authenticated Zendesk development account before rollout.
