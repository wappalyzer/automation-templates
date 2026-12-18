# Score Shopify leads in Google Sheets and alert sales in Slack

Use this manual workflow to turn a list of company names into a sales queue. Only priority leads reach Slack. Every processed row gets a status and a UTC timestamp.

## Test with one row

1. Import [leads.csv](leads.csv) into Google Sheets. Name the tab **Leads** and keep the headers in row 1.
2. Import [shopify-leads.json](shopify-leads.json) into n8n. Connect both Google Sheets nodes to the same document and tab. Match updates on **LeadID** using automatic mapping.
3. Install the [verified Wappalyzer node](https://www.wappalyzer.com/docs/integrations/n8n) and assign the same Wappalyzer credential to both steps. Use `sandbox_n8n_example` for the sample.
4. Connect Slack, invite the app to a test channel and supply its channel ID. Executing the workflow changes the sheet and sends a real Slack message even with a sandbox Wappalyzer key.
5. Run once. Example Store should resolve to store.example and score 70 for Shopify and retail. Check for **Priority** and one Slack alert. A second run skips the completed row.

## Process a batch

Use unique text IDs like L-002. Mark up to 20 leads **Ready** per run. The workflow validates IDs before making requests. Avoid overlapping runs. Use a live key with a credit limit for real companies. A matched company and stored website lookup cost up to two credits per row.

A missing domain or confidence below 80% triggers **Review company**. Inconclusive website results trigger **Review website**. A successful lookup without Shopify gets **No Shopify detected**. Shopify earns 60 points, Shopify Plus adds 20, Klaviyo adds 10 and retail adds 10. Edit **Score Shopify fit** to change these rules. Scores below 70 for Shopify stores are **Qualified**.

After an API failure, check which rows remain Ready before rerunning. If Slack fails after the sheet update, retry the Slack step with saved input. Resetting Status to Ready repeats qualification and can send another alert.
