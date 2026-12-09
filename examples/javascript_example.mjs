// Run Podcast Episode Tracker and print the episodes it returns.
//
// npm install apify-client
// APIFY_TOKEN=... node javascript_example.mjs
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });

const input = {
    podcasts: [
        'https://podcasts.apple.com/us/podcast/the-daily/id1200361736', // Apple Podcasts URL
        'Lex Fridman Podcast', // name: top Apple Podcasts match is used
        'https://podnews.net/rss', // RSS feed URL
        '1446336657', // Apple Podcasts ID (Buzzcast)
    ],
    maxEpisodesPerPodcast: 3,
    sinceDays: 30,
    onlyNew: false, // true: return only episodes not returned by earlier runs (direct API runs share one memory)
};

// Starts the run and waits for it to finish.
const run = await client.actor('duongtuanvu1111/podcast-episode-tracker').call(input);
const { items } = await client.dataset(run.defaultDatasetId).listItems();

for (const ep of items) {
    if (ep.status !== 'ok') {
        console.log(`ERROR ${ep.input}: ${ep.error}`);
        continue;
    }
    const minutes = ep.durationSeconds ? Math.round(ep.durationSeconds / 60) : '?';
    console.log(`${ep.podcastTitle}: ${ep.episodeTitle} (${minutes} min, ${ep.publishedAt})`);
    console.log(`    ${ep.episodeUrl || ep.audioUrl}`);
    if (ep.transcriptUrl) console.log(`    transcript: ${ep.transcriptUrl}`); // null when the show publishes none
}
