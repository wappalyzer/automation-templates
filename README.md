# Wappalyzer automation templates

Start with synthetic leads. The examples use the [Wappalyzer sandbox](https://www.wappalyzer.com/docs/api/v3/quickstart) and require no customer data. Save credentials in your automation platform. Keep automatic runs off until you have checked the results and the cost of a live run.

| Platform | Workflow | Format |
| --- | --- | --- |
| [Slack](slack/) | Send Watchlist changes and new saved export matches to a channel | Slack app manifest and self-hosted runner |
| [Zendesk](zendesk/) | Check the requester’s website from a support ticket | Private sidebar app |
| [Dynamics 365](dynamics-365/) | Enrich Dataverse accounts with website data | Power Automate custom connector and flow instructions |
| [Adobe Marketo Engage](marketo/) | Enrich a person from a trigger campaign | Webhook templates and field mappings |
| [n8n](n8n/) | Find a company domain and qualify Shopify leads | Importable workflow JSON |
| [Make](make/) | Pass confirmed Shopify domains to the next module | Public scenario and HTTP blueprint |
| [Zapier](zapier/) | Enrich Google Sheets leads and record their email status | Copilot prompt and field mapping |
| [Clay](clay/) | Resolve companies, identify technologies and verify emails | Shared table, CSV and HTTP column recipes |

A missing domain or an unsuccessful lookup needs review. Only treat an empty technology list as a result when the lookup status is `ok`. A technology match is evidence about the website, not permission to email anyone.

## Check the examples

Run `node --test slack/test.cjs test.cjs clay/test.cjs crm.test.cjs` with Node.js 22. Set `WAPPALYZER_SANDBOX_TEST=1` to test the synthetic Clay and CRM inputs against the public sandbox. These checks do not run the platform editors.
