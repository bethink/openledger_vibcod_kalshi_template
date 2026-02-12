

## Configure Environment Variables

Create a `.env.local` file in the root of your project:

```bash
# Generate a secret with: openssl rand -base64 32
NEXTAUTH_SECRET=your-generated-secret-here

# For development
NEXTAUTH_URL=http://localhost:3000

# Google OAuth Credentials (from Google Cloud Console)
GOOGLE_CLIENT_ID=your-google-client-id-here
GOOGLE_CLIENT_SECRET=your-google-client-secret-here
```

### Generate NEXTAUTH_SECRET

Run this command in your terminal:
```bash
openssl rand -base64 32
```

Copy the output and paste it as your `NEXTAUTH_SECRET` value.

## Update Production Environment Variables

When deploying to production (e.g., Vercel, Netlify):

1. Add all environment variables from `.env.local`
2. Update `NEXTAUTH_URL` to your production URL
3. Make sure the Google OAuth redirect URI includes your production domain

## 5. Test the Authentication

1. Start your development server:
   ```bash
   pnpm run dev
   ```


# Configuration Guide

This document explains how to configure the application using environment variables.

## Environment Variables

All environment variables should be set in a `.env.local` file in the root directory. You can copy `env.example` as a starting point:

```bash
cp env.example .env.local
```

## Kalshi Category Tags Configuration

The `NEXT_PUBLIC_KALSHI_CATEGORY_TAGS` environment variable controls which Kalshi markets are fetched and displayed in the application.

### Format

The variable should be a JSON object where:
- **Key**: Category name (e.g., "Politics", "Sports")
- **Value**: Comma-separated tags to filter markets within that category

### Example Configuration

**Default (if not set):**
```bash
NEXT_PUBLIC_KALSHI_CATEGORY_TAGS={"Politics":"Trump,House"}
```

**Multiple Categories:**
```bash
NEXT_PUBLIC_KALSHI_CATEGORY_TAGS={"Politics":"Trump,House,Senate","Sports":"NBA,NFL,MLB"}
```

**Single Category with Multiple Tags:**
```bash
NEXT_PUBLIC_KALSHI_CATEGORY_TAGS={"Politics":"Trump,Biden,House,Senate,Election"}
```

### How It Works

1. The application loads this configuration at startup
2. For each category-tags pair, it queries the Kalshi API to fetch series matching those filters
3. Markets from all matching series are aggregated and displayed in the UI
4. If the environment variable is not set or invalid, it falls back to the default configuration

### Adding New Categories

To add more categories or tags:

1. Edit your `.env.local` file
2. Update the `NEXT_PUBLIC_KALSHI_CATEGORY_TAGS` JSON object
3. Restart your development server (or redeploy for production)

**Example - Adding Sports:**
```bash
NEXT_PUBLIC_KALSHI_CATEGORY_TAGS={"Politics":"Trump,House","Sports":"NBA,NFL"}
```

### Kalshi Tags Reference

Common tags you might want to use:
- **Politics**: Trump, Biden, House, Senate, Election, Governor, President
- **Sports**: NBA, NFL, MLB, NHL, Soccer, Tennis
- **Economics**: Inflation, GDP, Unemployment, Fed
- **Climate**: Temperature, Weather, Hurricane

To discover available tags, you can explore the [Kalshi API documentation](https://trading-api.readme.io/reference/getseries) or browse categories on [Kalshi's website](https://kalshi.com/).

### Troubleshooting

**Markets not appearing:**
- Check that your JSON is valid (use a JSON validator)
- Verify the category and tags exist on Kalshi
- Check browser console for parsing errors
- Ensure you've restarted the dev server after changing `.env.local`

**Parsing errors:**
- Make sure to use double quotes (not single quotes) for JSON
- Escape special characters if needed
- The entire value should be on one line

**Example of invalid JSON:**
```bash
# ❌ WRONG - single quotes
NEXT_PUBLIC_KALSHI_CATEGORY_TAGS={'Politics':'Trump'}

# ✅ CORRECT - double quotes
NEXT_PUBLIC_KALSHI_CATEGORY_TAGS={"Politics":"Trump"}
```

## Other Environment Variables

See `GOOGLE_AUTH_SETUP.md` for authentication configuration.

### Quick Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXTAUTH_URL` | Yes | Your application URL |
| `NEXTAUTH_SECRET` | Yes | Secret for session encryption |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `NEXT_PUBLIC_KALSHI_CATEGORY_TAGS` | No | Kalshi market filters (JSON) |

**Note:** Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser and can be accessed client-side. Never put secrets in `NEXT_PUBLIC_` variables!
