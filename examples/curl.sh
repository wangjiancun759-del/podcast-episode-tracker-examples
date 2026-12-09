#!/usr/bin/env bash
# Run Podcast Episode Tracker and print one line per episode.
# Usage: APIFY_TOKEN=... ./curl.sh
# Needs: curl. jq is optional (used only to format the output).
set -euo pipefail
: "${APIFY_TOKEN:?Set APIFY_TOKEN (Apify Console > Settings > API & Integrations)}"

ACTOR="duongtuanvu1111~podcast-episode-tracker"

# Starts a run, waits for it to finish (up to 300 s) and returns the dataset items as JSON.
# onlyNew: true would return only episodes not returned before (direct API runs share one memory).
curl -sS --fail-with-body -X POST \
  "https://api.apify.com/v2/acts/${ACTOR}/run-sync-get-dataset-items" \
  -H "Authorization: Bearer ${APIFY_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
        "podcasts": ["https://podcasts.apple.com/us/podcast/the-daily/id1200361736", "Lex Fridman Podcast", "https://podnews.net/rss"],
        "maxEpisodesPerPodcast": 3,
        "onlyNew": false
      }' \
  | if command -v jq >/dev/null; then
      jq -r '.[] | if .status == "ok"
        then "\(.publishedAt)\t\(.podcastTitle)\t\(.episodeTitle)\t\(.durationSeconds // "-")s\t\(.transcriptUrl // "-")\t\(.episodeUrl // .audioUrl)"
        else "ERROR\t\(.input)\t\(.error)" end'
    else
      cat
    fi
