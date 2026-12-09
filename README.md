# podcast-episode-tracker-examples

Examples for calling the [Podcast Episode Tracker](https://apify.com/duongtuanvu1111/podcast-episode-tracker) Apify actor (Podcast Episode Tracker & RSS Scraper) from your own code and automation tools.

The actor takes a list of podcasts and returns one row per episode:

- each podcast can be an Apple Podcasts URL, an Apple Podcasts ID, an RSS feed URL or just a name (the top Apple Podcasts match is used),
- it reads the show's public RSS feed, found through Apple's free iTunes Search API (no browser, no proxies, no login),
- every episode has the same fields: `podcastTitle`, `episodeTitle`, `publishedAt`, `durationSeconds`, `audioUrl`, `episodeUrl`, `season`, `episode`, `showNotesMarkdown`, `transcriptUrl`, `transcripts` and more,
- with `onlyNew: true` it returns only episodes that earlier runs did not return, so a daily schedule becomes a feed of new releases.

This repo contains only examples. The actor itself runs on Apify.

## Quick start

1. Create a free Apify account and copy your API token from **Console > Settings > API & Integrations**.
2. Export it. Never commit it.

   ```bash
   export APIFY_TOKEN=your_token_here
   ```

3. Run one of the examples:

   ```bash
   ./examples/curl.sh                                   # curl (+ jq if installed)

   pip install apify-client
   python examples/python_example.py                    # Python

   npm install apify-client
   node examples/javascript_example.mjs                 # Node.js 18+
   ```

Example input:

```json
{
    "podcasts": [
        "https://podcasts.apple.com/us/podcast/the-daily/id1200361736",
        "Lex Fridman Podcast",
        "https://podnews.net/rss",
        "1446336657"
    ],
    "maxEpisodesPerPodcast": 5,
    "onlyNew": true,
    "sinceDays": 0,
    "country": "us"
}
```

Only `podcasts` is required. `country` is the two-letter Apple store used for Apple IDs and name searches; RSS feed URLs ignore it.

## What is in here

| Path | What it does |
|---|---|
| [`examples/curl.sh`](examples/curl.sh) | Runs the actor synchronously and prints one line per episode |
| [`examples/python_example.py`](examples/python_example.py) | Same with the `apify-client` Python package |
| [`examples/javascript_example.mjs`](examples/javascript_example.mjs) | Same with the `apify-client` npm package |
| [`n8n/workflow.json`](n8n/workflow.json) | n8n workflow: daily schedule, run the actor, keep `status: ok` rows, post each new episode to Slack |
| [`INTEGRATION.md`](INTEGRATION.md) | Step-by-step setup for n8n, Make, Zapier/webhooks, Google Sheets and plain cron |

## Good to know

- `onlyNew` memory is kept in a key-value store named `podcast-episode-tracker-seen` in your account, per saved Apify task and per feed URL. Runs started directly through the API without a task (including these examples) share one memory. Two different scripts calling the actor for the same show will therefore not both see the same new episode.
- The first `onlyNew` run returns the newest episodes (up to `maxEpisodesPerPodcast` per show) and marks the rest of the feed as seen. Later runs return only new releases.
- Episodes cut off by your max cost per run are not remembered, so they come in the next `onlyNew` run.
- `transcriptUrl` is a link the podcast publishes with the Podcasting 2.0 `<podcast:transcript>` tag. Many big shows do not publish one, then it is `null`. The actor never transcribes audio.
- A show that cannot be found or a feed that fails becomes one row with `status: "error"` and an `error` message. Filter on `status` in your pipeline.
- Apple-exclusive (subscription-only) shows have no public RSS feed and return an error row.
- Name searches are limited by Apple to about 20 a minute. For long lists, use Apple URLs, IDs or RSS URLs.
- Price: pay per result, one episode row (or error row) is one result. See the Pricing tab on the actor page for the current price.

## Links

- Actor page: https://apify.com/duongtuanvu1111/podcast-episode-tracker
- Actor ID for the API: `duongtuanvu1111~podcast-episode-tracker`
- Apify API docs: https://docs.apify.com/api/v2
- apify-client for Python: https://docs.apify.com/api/client/python
- apify-client for JavaScript: https://docs.apify.com/api/client/js
