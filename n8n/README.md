# Qualify Shopify leads by company name

1. Save [shopify-leads.json](https://raw.githubusercontent.com/wappalyzer/automation-templates/main/n8n/shopify-leads.json) and choose **Import from File** in a new workflow.
2. [Install the verified Wappalyzer node](https://www.wappalyzer.com/docs/integrations/n8n) if needed. Connect both Wappalyzer steps to a Wappalyzer API credential with the key `sandbox_n8n_example`.
3. Select **Execute workflow**. Example Store resolves to store.example. The workflow checks every technology slug and returns the original lookup with a qualification field.
4. Replace the manual trigger with your lead source and map the company name. Send confirmed Shopify matches to a CRM queue. Review unmatched companies separately. With a live key a company match and a stored lookup cost up to two credits per row.
