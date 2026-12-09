# Integration guide

How to get new podcast episodes from the shows you follow delivered to Slack, a spreadsheet, an LLM step or your own system, using the [Podcast Episode Tracker](https://apify.com/duongtuanvu1111/podcast-episode-tracker) actor.

All options below rely on the same facts:

- Each result row is one episode, with the same fields for every show (`podcastTitle`, `episodeTitle`, `publishedAt`, `durationSeconds`, `audioUrl`, `episodeUrl`, `showNotesMarkdown`, `transcriptUrl`, `status`, ...).
- With `"onlyNew": true`, a run returns only episodes that earlier runs did not return. On a day without new episodes the result is an empty array. The first run returns the newest episodes (up to `maxEpisodesPerPodcast` per show) and marks the rest of each feed as seen.
- `onlyNew` memory is kept per saved Apify task and per feed URL, in a key-value store named `podcast-episode-tracker-seen` in your account. Runs started straight from the API without a task share one memory called `default`. Use one saved task per digest, or one direct-call input per show list.
- A show that cannot be found, or a feed that fails, becomes one row with `"status": "error"`. Filter on `status == "ok"` before posting anywhere.

Useful API endpoints (send your token as `Authorization: Bearer <APIFY_TOKEN>`):

| What | Endpoint |
|---|---|
| Run and wait for the rows (max 300 s) | `POST https://api.apify.com/v2/acts/duongtuanvu1111~podcast-episode-tracker/run-sync-get-dataset-items` |
| Start a run without waiting | `POST https://api.apify.com/v2/acts/duongtuanvu1111~podcast-episode-tracker/runs` |
| Rows of the last successful run | `GET https://api.apify.com/v2/acts/duongtuanvu1111~podcast-episode-tracker/runs/last/dataset/items?status=SUCCEEDED` |

Get your token in **Apify Console > Settings > API & Integrations**.

## Option 0: schedule inside Apify (recommended base for all options)

1. Open the [actor page](https://apify.com/duongtuanvu1111/podcast-episode-tracker) and click **Try for free**.
2. Paste your shows into **Podcasts** (Apple Podcasts URLs, Apple IDs, RSS URLs or names), set **Max episodes per podcast**, and turn on **Only new episodes**.
3. Click **Start** once. This first run is the baseline: it returns the newest episodes and marks the rest of each feed as seen.
4. Click **Save as a new task**. Give it a name such as `podcast-digest-daily`. The task now has its own `onlyNew` memory.
5. Go to **Schedules > Create new**, choose daily (or hourly) at a fixed time, and add the task.

Now Apify checks the feeds on schedule and each run contains only new episodes. The sections below send them somewhere you will see them.

## n8n

Import [`n8n/workflow.json`](n8n/workflow.json), or build it yourself:

1. In n8n, create a credential of type **Header Auth**. Set **Name** to `Authorization` and **Value** to `Bearer <your Apify token>`.
2. Add a **Schedule Trigger** node: every day, at 07:00.
3. Add an **HTTP Request** node:
   - Method: `POST`
   - URL: `https://api.apify.com/v2/acts/duongtuanvu1111~podcast-episode-tracker/run-sync-get-dataset-items`
   - Authentication: Generic Credential Type, then Header Auth, then the credential from step 1
   - Send Body: on, Body Content Type: JSON, Specify Body: Using JSON
   - JSON: `{"podcasts": ["https://podcasts.apple.com/us/podcast/the-daily/id1200361736", "Lex Fridman Podcast", "https://podnews.net/rss"], "maxEpisodesPerPodcast": 5, "onlyNew": true}`
   - Options, Timeout: `310000` (the sync endpoint waits up to 300 seconds)

   n8n turns each row of the returned array into one item. If there are no new episodes, the array is empty and the workflow stops here.
4. Add an **IF** node with the condition `{{ $json.status }}` (String) **is equal to** `ok`. Error rows go to the false branch, where you can send them to yourself instead of the team channel.
5. On the true branch, add a **Slack** node (Send Message) with the text:

   ```
   {{ $json.podcastTitle }}: {{ $json.episodeTitle }} ({{ Math.round($json.durationSeconds / 60) }} min)
   {{ $json.episodeUrl || $json.audioUrl }}
   {{ $json.transcriptUrl ? 'Transcript: ' + $json.transcriptUrl : '' }}
   ```

6. After importing the JSON file, open the HTTP Request and Slack nodes and select your own credentials. The file contains placeholders (`REPLACE_WITH_YOUR_CREDENTIAL_ID`) instead of real credentials. Change the shows and the Slack channel, then activate the workflow.

For AI summaries, add an LLM node (OpenAI, Anthropic, etc.) between the IF and Slack nodes and give it `{{ $json.showNotesMarkdown }}`. When `transcriptUrl` is not null, an extra HTTP Request node can download the transcript text first.

This workflow calls the actor directly, so it uses the shared `default` memory. If you prefer to keep the schedule in Apify (Option 0), replace the HTTP Request with a GET to the "rows of the last successful run" endpoint and run the n8n workflow an hour after the Apify schedule. Note that this endpoint returns the last successful run of the actor in your account, whichever task started it, so it fits best when you have one digest.

## Make

1. Create a scenario and set its schedule to **Every day** at a fixed time.
2. Add **HTTP > Make a request**:
   - URL: `https://api.apify.com/v2/acts/duongtuanvu1111~podcast-episode-tracker/run-sync-get-dataset-items`
   - Method: `POST`
   - Headers: `Authorization` = `Bearer <your Apify token>`
   - Body type: Raw, Content type: JSON (application/json)
   - Request content: `{"podcasts": ["Lex Fridman Podcast", "https://podnews.net/rss"], "maxEpisodesPerPodcast": 5, "onlyNew": true}`
   - Parse response: Yes
   - Timeout: 300
3. Run the module once so Make learns the response structure.
4. Add **Flow Control > Iterator** and map the response **Data** array into it. Each bundle is now one episode.
5. Click the link after the Iterator and add a **filter**: `status` (Text operators) **Equal to** `ok`. Add `transcriptUrl` **Exists** if you only want episodes with a transcript.
6. Add **Slack > Create a Message** and map `podcastTitle`, `episodeTitle` and `episodeUrl` into the text.
7. Save and turn the scenario on.

Make also has an official Apify app. With it you can use **Watch Actor Runs** on the task from Option 0, then **Get Dataset Items**, instead of the HTTP module. That way the task's own `onlyNew` memory is used.

## Zapier, or any webhook receiver, via Apify integrations

This keeps the schedule in Apify (Option 0) and pushes to the other tool when a run finishes.

Zapier:

1. Create a Zap. As the trigger, choose the **Apify** app and the **Finished Task Run** event, connect your Apify account, and select the task from Option 0.
2. Add the action **Apify > Fetch Dataset Items** and map the dataset ID from the trigger.
3. If the step returns several rows at once, add **Looping by Zapier** so each episode is handled separately. Add **Filter by Zapier** to continue only if `status` is `ok`.
4. Add **Slack > Send Channel Message**, **Gmail > Send Email**, **Notion > Create Database Item** or any other action, using `podcastTitle`, `episodeTitle`, `publishedAt`, `episodeUrl` and `showNotesMarkdown`.

Plain webhook (your own app, a Slack workflow webhook, etc.):

1. Open the task from Option 0 and go to the **Integrations** tab.
2. Add an **HTTP webhook**. Set the event to **Run succeeded** and the URL to your endpoint.
3. Apify sends a JSON payload that includes `resource.defaultDatasetId`. Your endpoint then fetches `https://api.apify.com/v2/datasets/<defaultDatasetId>/items` with your token. With `onlyNew` on, every `ok` row is an episode you have not received before, so you can insert them into your database keyed on `feedUrl` + `guid`.

The same **Integrations** tab also lists ready-made Slack and email integrations. They send one message when the run finishes, not one per episode, so use them as a "new episodes are in" notice.

## Google Sheets

Simplest way: use the Apify Google Sheets integration.

1. Open the task from Option 0, go to **Integrations**, and add **Google Sheets** (connect your Google account when asked).
2. Choose the spreadsheet and set it to append the run's rows after each successful run.

With `onlyNew` on, the sheet becomes a growing log of every new episode, one row per episode, with `publishedAt` for sorting, `durationSeconds` for totals and `audioUrl` for listening. Long `showNotesMarkdown` cells can be hidden or removed in the sheet.

Alternative without an integration: in n8n or Make, follow the steps above and replace the Slack node with **Google Sheets > Append row**, mapping only the fields you want.

Do not paste a URL that contains `?token=` into a spreadsheet formula such as `IMPORTDATA`. Anyone with access to the sheet could read your token.

## Plain cron + curl

For a server you already have. No other tool needed.

1. Save [`examples/curl.sh`](examples/curl.sh) or the script below as `/usr/local/bin/new-episodes.sh`, and make it executable.

   ```bash
   #!/usr/bin/env bash
   set -euo pipefail
   rows=$(curl -sS --fail-with-body -X POST \
     "https://api.apify.com/v2/acts/duongtuanvu1111~podcast-episode-tracker/run-sync-get-dataset-items" \
     -H "Authorization: Bearer ${APIFY_TOKEN}" \
     -H "Content-Type: application/json" \
     -d '{"podcasts": ["Lex Fridman Podcast", "https://podnews.net/rss"], "maxEpisodesPerPodcast": 5, "onlyNew": true}')
   episodes=$(echo "$rows" | jq -r '.[] | select(.status == "ok") | "\(.podcastTitle): \(.episodeTitle)\n  \(.episodeUrl // .audioUrl)"')
   if [ -n "$episodes" ]; then
     echo "$episodes" | mail -s "New podcast episodes" you@example.com
   fi
   ```

2. Put the token in a file only your user can read, for example `~/.apify_token` with `chmod 600`.
3. Add a crontab line with `crontab -e`:

   ```
   0 7 * * * APIFY_TOKEN=$(cat ~/.apify_token) /usr/local/bin/new-episodes.sh
   ```

4. Make sure `jq` and a working `mail` command are installed, or replace `mail` with a `curl` POST to a Slack incoming webhook.

The run uses the shared API memory, so keep one show list per script. For lists that take longer than 300 seconds (many name searches), start the run with `POST .../runs`, wait, and read the rows with the "last successful run" endpoint.
