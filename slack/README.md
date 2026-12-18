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
