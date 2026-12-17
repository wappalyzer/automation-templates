# Route Shopify stores in Make

This blueprint targets the **Look Up a Website** v3 preview module. Check that your [Make account has the module](https://www.wappalyzer.com/docs/integrations/make) before importing. The older Get Technologies module has different outputs.

1. Save [shopify-leads.json](https://raw.githubusercontent.com/wappalyzer/automation-templates/main/make/shopify-leads.json). In a new scenario, choose **Import Blueprint** and select the file. Leave scheduling off.
2. Open the Wappalyzer module and select a Wappalyzer API v3 connection using `sandbox_example`. No connection is bundled.
3. Choose **Run once**. The first module supplies store.example. The filter requires status ok and a technology with slug shopify. The last module sets shopifyLead to store.example.
4. Change the first value to empty.example. The last module should receive no bundle.
5. For live use, map a lead domain into the first variable, switch to a live connection and append a CRM update after the filter. A stored lookup costs one credit. Handle unsuccessful lookups separately before marking any company as a non-match.
