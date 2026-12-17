# Enrich Dynamics 365 Sales accounts with Power Automate

This [Power Platform custom connector](wappalyzer.swagger.json) uses Wappalyzer API v3. It provides three actions for use alongside Microsoft Dataverse. It does not provision fields or change records on import. You need permission to create custom connectors, a compatible Power Automate licence and a policy allowing both connectors in a flow.

## Install and test

1. Download [wappalyzer.swagger.json](https://raw.githubusercontent.com/wappalyzer/automation-templates/main/dynamics-365/wappalyzer.swagger.json). In your development environment in Power Automate, open **Custom connectors** and choose **New custom connector → Import an OpenAPI file**.
2. Name it Wappalyzer. Check that the host is `api.wappalyzer.com`, the base path is `/v3` and authentication uses the Authorization header. Create the connector.
3. Create a test connection. Enter the full value `Bearer sandbox_example`, including the space. Keep it in the connection, outside the flow definition.
4. Test **Look up website technologies** with one target, `store.example`, and one set, `company`. Expect status `ok` and Shopify in the technologies array. **Resolve a company name** returns `store.example` for `Example Store`. **Verify an email address** returns `valid` for `sales@store.example`.

## Build a one-account enrichment flow

1. In a sandbox, create text columns on Accounts for Wappalyzer Status, Wappalyzer Industry and Wappalyzer Technologies. Use a multiline text column for technologies. Keep standard CRM fields unchanged.
2. Use Dataverse **When a row is added, modified or deleted**, change type **Added or Modified**, table **Accounts**, scope **User**. Set **Select columns** to `websiteurl` and **Filter rows** to `websiteurl ne null`. Skip empty strings. Updating enrichment columns alone must not retrigger the flow.
3. Add **Look up website technologies**, rename it `Lookup`, insert Website URL as one target and add `company` to sets. If the input takes an array, use `createArray(triggerBody()?['websiteurl'])`. For retries, use `concat('lookup-',workflow()?['run']?['name'])` as the idempotency key for this single request.
4. Add **Compose**, rename it `Result` and use `first(body('Lookup')?['items'])`. Branch on `equals(outputs('Result')?['status'],'ok')`.
5. On success, add **Select** named `TechnologyNames`. Use `outputs('Result')?['technologies']` as the input and switch the mapping to text mode with `item()?['name']`. In **Update a row**, use Accounts and `triggerBody()?['accountid']`. Map the three custom fields to the returned status, `outputs('Result')?['company']?['industry']` and `join(body('TechnologyNames'), ', ')`. Leave missing industry data unchanged.
6. For a non-ok item, update only the status. On HTTP failure, route the run for review. Test with one sample record before changing the connection or widening scope.

For leads with no website, resolve the company name and review the candidate domain and confidence before saving it. Verify email only when needed. A stored lookup, company match and email check each cost one credit with a live key. Start with a [capped key](https://workspace.wappalyzer.com/settings/api-keys) and limit flow concurrency to your [rate limit](https://www.wappalyzer.com/docs/api/v3/rate-limits).
