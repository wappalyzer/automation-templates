# Enrich new spreadsheet leads with Wappalyzer

[Connect Wappalyzer 2.0.0](https://www.wappalyzer.com/docs/integrations/zapier) and import [leads.csv](leads.csv) into a new Google Sheet. Use the same sandbox connection for both actions. This is a guided setup, not an importable Zap file.

## Paste into Zapier Copilot

> Create a draft Zap. Trigger on New Spreadsheet Row in Google Sheets. In Wappalyzer, use Find Website Technologies with the Website column and Scan Live off. Use Verify Email Address with the Email column from the trigger. Use Update Spreadsheet Row in the original worksheet with the trigger row ID. Write Technology Names to Technologies and Verification Status to Email status. Preserve the original inputs. Do not send email or publish the Zap.

## Check the field mapping

| Step | Input | Expected test result |
| --- | --- | --- |
| New Spreadsheet Row | First sample row | store.example and sales@store.example |
| Find Website Technologies | Website URL or Domain ← Website | Technology Names includes Shopify |
| Verify Email Address | Email Address ← Email | Verification Status is valid |
| Update Spreadsheet Row | Row ← trigger row ID | Both results appear on the same row |

If Copilot cannot find the invited app, select the actions manually. Test on the sample sheet with `sandbox_example` before changing connections. Use a new-row trigger to avoid processing your own updates. Filter the Technologies column for Shopify and review unknown email results separately. A multi-step Zap may require a paid plan. Live checks cost up to two credits per complete row.
