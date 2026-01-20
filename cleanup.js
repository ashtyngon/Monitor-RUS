// cleanup.js — Remove duplicate articles from Notion database
require('dotenv').config();
const { Client } = require('@notionhq/client');

// Initialize Notion client with extended timeout
// Note: timeoutMs is available in @notionhq/client v2.0.0+
const notion = new Client({
  auth: process.env.NOTION_API_KEY,
  timeoutMs: 1200000, // 20 minutes for large databases
});

const databaseId = process.env.NOTION_DATABASE_ID;
const delay = (ms) => new Promise(r => setTimeout(r, ms));

// Validate environment variables
if (!process.env.NOTION_API_KEY || !process.env.NOTION_DATABASE_ID) {
  console.error('Error: Missing required environment variables');
  console.error('Please set NOTION_API_KEY and NOTION_DATABASE_ID in your .env file');
  process.exit(1);
}

async function cleanupDuplicates() {
  console.log('Fetching all pages from the database. This might take a while...');
  const pagesByUrl = new Map();
  let cursor = undefined;
  let totalPages = 0;

  // 1. Fetch all pages and group them by URL
  try {
    while (true) {
      const { results, next_cursor } = await notion.databases.query({
        database_id: databaseId,
        page_size: 100,
        start_cursor: cursor,
      });

      totalPages += results.length;
      console.log(`Fetched ${totalPages} pages so far...`);

      for (const page of results) {
        const urlProp = page.properties['URL'];
        if (urlProp && urlProp.url) {
          const url = urlProp.url;
          if (!pagesByUrl.has(url)) {
            pagesByUrl.set(url, []);
          }
          pagesByUrl.get(url).push(page.id);
        }
      }

      if (!next_cursor) break;
      cursor = next_cursor;
      await delay(100); // Small delay between pagination requests
    }
  } catch (error) {
    console.error('Error fetching pages from Notion:', error.message);
    throw error;
  }

  console.log(`\nFetched ${totalPages} total pages`);
  console.log(`Found ${pagesByUrl.size} unique URLs`);

  // 2. Identify duplicates and archive them
  let duplicatesFound = 0;
  let pagesToDelete = [];
  
  for (const [url, pageIds] of pagesByUrl.entries()) {
    if (pageIds.length > 1) {
      const duplicatesCount = pageIds.length - 1;
      duplicatesFound += duplicatesCount;
      console.log(`Found ${duplicatesCount} duplicate(s) for URL: ${url}`);
      
      const idsToDelete = pageIds.slice(1);
      pagesToDelete.push(...idsToDelete);
    }
  }

  if (pagesToDelete.length === 0) {
    console.log('No duplicates found. Your database is clean! ✨');
    return;
  }

  console.log(`\nReady to delete a total of ${duplicatesFound} duplicate pages.`);

  // 3. Archive the duplicate pages
  for (let i = 0; i < pagesToDelete.length; i++) {
    const pageId = pagesToDelete[i];
    try {
      await notion.pages.update({
        page_id: pageId,
        archived: true,
      });
      console.log(`[${i + 1}/${pagesToDelete.length}] Archived duplicate page: ${pageId}`);
      await delay(200); // Be kind to the Notion API
    } catch (error) {
      console.error(`Failed to archive page ${pageId}:`, error.message);
    }
  }

  console.log('\nCleanup complete!');
}

cleanupDuplicates().catch(err => {
  console.error('An error occurred during cleanup:', err);
  process.exit(1);
});
