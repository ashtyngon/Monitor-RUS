# Monitor-RUS

A Node.js application that monitors Russian independent news sources via RSS feeds and automatically pushes new articles to a Notion database. Perfect for tracking news from multiple sources in one centralized location.

## Features

- Fetches articles from 24+ Russian independent news sources
- Automatically deduplicates articles based on normalized URLs
- Scheduled execution every 30 minutes via GitHub Actions
- Manual cleanup tool to remove duplicate entries
- Rate limiting to respect API limits

## News Sources

The monitor tracks articles from:
- Медуза, Инсайдер, Медиазона, Верстка
- Важные истории, Новая газета, Агентство
- The Bell, Эхо, Дождь, Тайга.инфо
- Проект, Досье, Bellingcat (RU), ОВД-Инфо
- Re:Russia, Carnegie, Faridaily
- BBC Russian, Настоящее Время, Радио Свобода
- DW (на русском), The Guardian
- And more...

## Prerequisites

- Node.js (LTS version recommended)
- A Notion account with API access
- A Notion database with the following properties:
  - `Headline` (Title)
  - `URL` (URL)
  - `Source` (Text)
  - `Date` (Date)
  - `Dedupe Key` (Text)

## Setup

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd Monitor-RUS
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create Notion Integration

1. Go to [https://www.notion.so/my-integrations](https://www.notion.so/my-integrations)
2. Click "New integration"
3. Give it a name (e.g., "RSS Monitor")
4. Copy the "Internal Integration Token"

### 4. Setup Notion Database

1. Create a new database in Notion
2. Add the following properties (case-sensitive):
   - `Headline` - Title type
   - `URL` - URL type
   - `Source` - Text type
   - `Date` - Date type
   - `Dedupe Key` - Text type
3. Share the database with your integration:
   - Click "..." menu on the database
   - Click "Connections"
   - Select your integration

### 5. Get Database ID

From your database URL:
```
https://www.notion.so/workspace/DATABASE_ID?v=...
```
Copy the `DATABASE_ID` (32-character string before `?v=`)

### 6. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and add your credentials:
```
NOTION_API_KEY=your_notion_api_key_here
NOTION_DATABASE_ID=your_database_id_here
```

## Usage

### Run Locally

Fetch new articles:
```bash
npm start
```

Or directly:
```bash
node index.js
```

Clean up duplicates:
```bash
node cleanup.js
```

### GitHub Actions (Automated)

The repository includes two workflows:

1. **Scheduled Fetch** (`.github/workflows/schedule.yml`)
   - Runs every 30 minutes automatically
   - Can be triggered manually via "Actions" tab

2. **Manual Cleanup** (`.github/workflows/cleanup.yml`)
   - Removes duplicate entries
   - Run manually when needed

#### Setup GitHub Secrets

1. Go to your repository Settings > Secrets and variables > Actions
2. Add the following secrets:
   - `NOTION_API_KEY`: Your Notion integration token
   - `NOTION_DATABASE_ID`: Your database ID

## How It Works

### Deduplication Strategy

The system uses a multi-layered approach to prevent duplicates:

1. **URL Normalization**: Strips tracking parameters, protocols, and standardizes URLs
2. **Google News Unwrapping**: Extracts canonical URLs from Google News redirect links
3. **Database Checking**: Compares against existing entries before adding
4. **Dedupe Key**: Stores normalized URL for future comparisons

### Article Processing

1. Fetches RSS feeds from all configured sources
2. Normalizes article URLs
3. Checks against existing articles in Notion
4. Adds new articles with metadata (headline, source, date, URL)
5. Includes 200ms delay between API calls to respect rate limits

### Cleanup Process

The cleanup script:
1. Fetches all pages from the database
2. Groups them by URL
3. Identifies duplicates (keeps the first, marks others for deletion)
4. Archives duplicate pages
5. Handles large databases with pagination

## Troubleshooting

### Common Issues

**"Could not fetch keys from Notion"**
- Verify the `Dedupe Key` property exists and is type "Text"
- Ensure your integration has access to the database

**"Request timeout"**
- Normal for large databases during cleanup
- The cleanup script has extended timeouts
- Consider running during off-peak hours

**"No items from: [Source Name]"**
- The RSS feed might be temporarily unavailable
- Google News feeds may have rate limits
- Check if the source URL is still valid

**Rate Limiting**
- Default delay is 200ms between requests
- Increase delay if you encounter rate limit errors
- Notion API has limits: 3 requests/second

### Logs

When running locally, the scripts output detailed logs:
- Articles being added
- Sources being processed
- Errors encountered
- Duplicate detection results

## Configuration

### Adding New RSS Feeds

Edit `index.js` and add to the `feeds` array:

```javascript
{ name: 'Source Name', url: 'https://example.com/rss' }
```

### Adjusting Delays

Modify the delay value in `index.js` (line 125) and `cleanup.js` (line 75):

```javascript
await delay(200); // milliseconds
```

### Changing Schedule

Edit `.github/workflows/schedule.yml`:

```yaml
schedule:
  - cron: "*/30 * * * *"  # Every 30 minutes
```

## License

This project is open source and available under the MIT License.

## Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues.

## Disclaimer

This tool is for personal news monitoring purposes. Please respect the terms of service of all news sources and APIs used.
