# Wappalyzer Alerts for Slack

Run Node.js 22 on a persistent host. Preview sample Slack blocks without connecting Slack or using live credits.

```sh
node slack/alerts.cjs --preview
```

1. In [Slack apps](https://api.slack.com/apps), create an app from [manifest.json](manifest.json). Authorize the incoming webhook for a channel whose members may see website names, technologies and event times. Copy its URL from Incoming Webhooks.
2. Create a dedicated [Wappalyzer key](https://workspace.wappalyzer.com/settings/api-keys) with **Allow workflow events**. It can read retained workspace events. Configure Watchlist sites or export a saved list twice with Website included.
3. Inject SLACK_WEBHOOK_URL and WAPPALYZER_API_KEY through your host’s secret manager. Set STATE_DIR to a private, persistent directory outside the checkout.
4. Schedule `node slack/alerts.cjs` every five minutes with overlapping runs disabled. First run records the latest position for each feed. Changing either credential or losing the directory starts a new baseline.

[Events](https://www.wappalyzer.com/docs/api/v3/events) are retained for seven days. Reads count toward rate limits. A failed run exits nonzero and the next scheduled invocation retries from the last successful delivery. Monitor failures. An interruption between Slack acceptance and saving the position can duplicate an alert. Disable the schedule and revoke both credentials to disconnect.

## Customize alerts

Upload [the Wappalyzer icon](icon.png) under Basic Information → Display Information in Slack. Each notification includes the website and change. Slack displays the event time in the reader’s time zone. Website and saved list links open Workspace and require access to the relevant workspace. Sandbox matches link to the list overview because their IDs are synthetic.

For named lists, set LIST_NAMES_FILE to the absolute path of a private JSON file such as `{"view-id":"Australian retailers"}`. Use the view parameter from the saved list URL. Only include names safe for channel members. Without a name the alert still links to the saved list by ID.

The runner queries Wappalyzer’s free public catalog by technology name without credentials. If an exact match is unavailable, the alert still includes the technology name. Within each polling batch, changes with the same website and observation timestamp share one message, up to eight changes. Separate pages or polling runs may produce separate messages. Run one instance per connection and keep its state directory between upgrades.
