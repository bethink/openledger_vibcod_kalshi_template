# Google Authentication Setup Guide

This guide will help you configure Google OAuth authentication for your application.

## 1. Install Dependencies

First, install the NextAuth.js package:

```bash
pnpm install next-auth
```

## 2. Create Google OAuth Credentials

### Step 1: Go to Google Cloud Console
1. Visit [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account

### Step 2: Create a New Project (or select existing)
1. Click on the project dropdown at the top
2. Click "NEW PROJECT"
3. Give it a name (e.g., "OpenLedger Auth")
4. Click "CREATE"

### Step 3: Enable Google+ API
1. Go to "APIs & Services" > "Library"
2. Search for "Google+ API"
3. Click on it and press "ENABLE"

### Step 4: Create OAuth Credentials
1. Go to "APIs & Services" > "Credentials"
2. Click "CREATE CREDENTIALS" > "OAuth client ID"
3. If prompted, configure the OAuth consent screen:
   - Choose "External" user type
   - Fill in the required fields (App name, User support email, Developer contact)
   - Add scopes: `./auth/userinfo.email` and `./auth/userinfo.profile`
   - Save and continue

4. Create OAuth Client ID:
   - Application type: "Web application"
   - Name: "OpenLedger Web Client"
   - Authorized JavaScript origins:
     - `http://localhost:3000` (for development)
     - Your production URL (e.g., `https://yourdomain.com`)
   - Authorized redirect URIs:
     - `http://localhost:3000/api/auth/callback/google` (for development)
     - `https://yourdomain.com/api/auth/callback/google` (for production)
   - Click "CREATE"

5. Copy your Client ID and Client Secret

## 3. Configure Environment Variables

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

## 4. Update Production Environment Variables

When deploying to production (e.g., Vercel, Netlify):

1. Add all environment variables from `.env.local`
2. Update `NEXTAUTH_URL` to your production URL
3. Make sure the Google OAuth redirect URI includes your production domain

## 5. Test the Authentication

1. Start your development server:
   ```bash
   pnpm run dev
   ```

2. Navigate to `http://localhost:3000`
3. Click "Log in" button
4. Click "Continue with Google"
5. Sign in with your Google account
6. You should be redirected back to the homepage, now logged in

## Features Implemented

✅ Google OAuth authentication
✅ Session management with NextAuth.js
✅ Protected routes support
✅ User profile display in header
✅ Sign out functionality
✅ TypeScript type definitions

## File Structure

```
lib/
  └── auth.ts                          # NextAuth configuration
app/
  └── api/
      └── auth/
          └── [...nextauth]/
              └── route.ts              # NextAuth API routes
components/
  ├── session-provider.tsx             # Client-side session provider
  ├── auth-dialog.tsx                  # Updated with real OAuth
  └── kalshi-header.tsx                # Shows user session
types/
  └── next-auth.d.ts                   # TypeScript definitions
```

## Troubleshooting

### Error: "Redirect URI mismatch"
- Make sure your redirect URI in Google Cloud Console exactly matches: `http://localhost:3000/api/auth/callback/google`
- Check for trailing slashes or typos

### Error: "Missing NEXTAUTH_SECRET"
- Generate a secret using `openssl rand -base64 32`
- Add it to your `.env.local` file

### Session not persisting
- Check that SessionProvider is wrapping your app in `layout.tsx`
- Clear your browser cookies and try again

### Google API not enabled
- Make sure you've enabled the "Google+ API" in the Google Cloud Console

## Security Notes

⚠️ **Important:**
- Never commit `.env.local` to version control
- Keep your `GOOGLE_CLIENT_SECRET` secure
- Use different OAuth clients for development and production
- Regularly rotate your `NEXTAUTH_SECRET`

## Next Steps

You can extend this authentication system by:
- Adding more OAuth providers (GitHub, Facebook, etc.)
- Implementing database session storage
- Adding user roles and permissions
- Creating protected API routes
- Adding email/password authentication
