# Route Shopify stores in Make

[Use this scenario in Make](https://us1.make.com/public/shared-scenario/YVcQU7FZqlb/qualify-shopify-stores-with-wappalyzer) or save [shopify-leads.json](https://raw.githubusercontent.com/wappalyzer/automation-templates/main/make/shopify-leads.json) and import it into a new scenario. Leave scheduling off.

1. Choose **Run once**. The first module supplies store.example. The HTTP module calls Wappalyzer with the public sandbox credential `sandbox_example`. No private key is required.
2. The filter requires status ok and a technology with slug shopify. The last module sets shopifyLead to store.example.
3. Change the sample to empty.example. The final module should receive no bundle.

## Use live data

Work in a private copy. Use an HTTP module with a secure API key connection for the Authorization header. Set the connection value to Bearer followed by a space and your live key. Remove the sandbox header. Never enter a private key in a shared module field.

Keep the POST URL, JSON content type and response parsing from the sample. Map only validated domains into the targets array. If the module number changes, remap both filter fields to the first item of the parsed response. Append a CRM update after the filter. A stored lookup costs one Wappalyzer credit. Handle unsuccessful lookups separately before marking any company as a non-match. See [Wappalyzer for Make](https://www.wappalyzer.com/docs/integrations/make).
