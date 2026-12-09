"""Run Podcast Episode Tracker with apify-client and print each episode.

pip install apify-client
export APIFY_TOKEN=...
python python_example.py
"""
import os

from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])

run_input = {
    "podcasts": [
        "https://podcasts.apple.com/us/podcast/the-daily/id1200361736",  # Apple Podcasts URL
        "Lex Fridman Podcast",  # name: top Apple Podcasts match is used
        "https://podnews.net/rss",  # RSS feed URL
        "1446336657",  # Apple Podcasts ID (Buzzcast)
    ],
    "maxEpisodesPerPodcast": 3,
    "sinceDays": 30,
    # True: return only episodes not returned by earlier runs. Direct API runs share one memory.
    "onlyNew": False,
}

# Starts the run and waits for it to finish.
run = client.actor("duongtuanvu1111/podcast-episode-tracker").call(run_input=run_input)

for ep in client.dataset(run["defaultDatasetId"]).iterate_items():
    if ep["status"] != "ok":
        print(f"ERROR {ep['input']}: {ep['error']}")
        continue
    minutes = round(ep["durationSeconds"] / 60) if ep["durationSeconds"] else "?"
    print(f"{ep['podcastTitle']}: {ep['episodeTitle']} ({minutes} min, {ep['publishedAt']})")
    print(f"    {ep['episodeUrl'] or ep['audioUrl']}")
    if ep["transcriptUrl"]:  # null for shows that do not publish transcripts
        print(f"    transcript: {ep['transcriptUrl']}")
