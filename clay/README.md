# Wappalyzer in Clay

[Copy the Clay table](https://app.clay.com/shared-table/share_0tq7ryq2W32PWVYayQi) to start with the column layout and first sandbox result. The shared results are static. Add the HTTP API enrichments below to process your own leads.

[Preview the four sample rows with sandbox results](results.csv). Use example.csv as the input to build your own columns.

Use Clay’s **HTTP API** enrichment with your own Wappalyzer account. The [recipes](recipes.json) are field-by-field settings for three enrichment columns. Clay expects you to select the column references in the editor.

1. Start with a blank table. Import [example.csv](example.csv) or use your own columns named **Company**, **Website** and **Email**. Turn off automatic runs while configuring the table.
2. Add an **HTTP API** enrichment. Under **Select header account**, choose **Add account**. Save `Authorization` with the value `Bearer sandbox_clay_example` in a new account called **Wappalyzer sample**. Set `Content-Type` to `application/json`. Keep credentials in the saved account and out of table cells and plain-text headers.
3. For each recipe, select **POST**, paste the URL and JSON body, and replace the slash reference inside the quotes with the corresponding column from Clay’s picker. Check the preview to make sure the value is a JSON string, especially if the name contains a quote.
4. Set the run condition from the recipe. For companies without a website, return `match.host` first. Use that result when the original Website field is blank. Skip a lookup if neither field has a value.
5. Run one row at a time. Expand the returned JSON in Clay and map the desired fields. The first item’s technologies include Shopify for `store.example`. The last two examples cover an empty technology list and a different website.
6. For your own rows, create a separate header account using a [live key](https://workspace.wappalyzer.com/settings/api-keys) with a monthly limit. Switch the enrichment to that account. Check the number of rows that will run and the combined cost before enabling automatic runs.

## Retries

For repeatable retries add an `Idempotency-Key` header with a unique, stable value per operation and input revision, for example `clay-lookup-row42-v1`. Map a column with distinct values across rows. Use 8–128 letters, numbers, dots, hyphens, underscores or colons. Never put a fixed example on a whole column. Reuse the same reference only when retrying the same request within seven days. Change the reference when the input or action changes.

Follow [Clay’s HTTP API setup](https://university.clay.com/docs/http-api-integration-overview) and [Wappalyzer rate limits](https://www.wappalyzer.com/docs/api/v3/rate-limits). A rate-limited request can be retried later. A new paid run can spend credits again.

Run `node --test clay/test.cjs` locally. Set `WAPPALYZER_SANDBOX_TEST=1` to include a fixed synthetic example against each live sandbox endpoint. These checks never read a private API key.
