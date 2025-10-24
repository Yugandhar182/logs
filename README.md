# Next.js Sentry Integration Demo

This project demonstrates how to integrate Sentry error tracking in a Next.js application with both frontend and backend error handling.

## Features

- ✅ Complete Sentry setup for Next.js
- ✅ Frontend error tracking with React components
- ✅ Backend error tracking in API routes
- ✅ Form validation with error reporting
- ✅ Client-side and server-side validation
- ✅ Error breadcrumbs and context
- ✅ User identification in Sentry
- ✅ Test buttons for triggering different error types

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Sentry:**
   - Copy `.env.local.example` to `.env.local`
   - Replace the Sentry DSN with your actual project DSN from https://sentry.io
   - Update `next.config.js` with your Sentry organization and project names

3. **Get your Sentry DSN:**
   - Go to https://sentry.io and create a new project
   - Choose "Next.js" as the platform
   - Copy the DSN from the project settings

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open http://localhost:3000** to see the form

## Testing Error Tracking

### Frontend Errors:
- Click "Test Client Error" to trigger a null reference error
- Click "Test Async Error" to trigger an asynchronous error
- Submit empty form to see validation errors

### Backend Errors:
- Enter "error" as the name to trigger a server error
- Use email containing "invalid" to trigger server validation error
- The API has a 10% chance of random database errors for testing

### Validation Errors:
- Leave fields empty to trigger required field errors
- Enter invalid email format
- Enter age below 18 or above 120
- Enter message with less than 10 characters

## File Structure

```
src/
├── app/
│   ├── api/submit/
│   │   └── route.ts          # API route with error handling
│   ├── globals.css           # Global styles
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Main page
├── components/
│   └── ValidationForm.tsx    # Form component with Sentry integration
├── sentry.client.config.ts   # Client-side Sentry config
├── sentry.server.config.ts   # Server-side Sentry config
├── sentry.edge.config.ts     # Edge runtime Sentry config
└── instrumentation.ts        # Sentry instrumentation
```

## Sentry Features Demonstrated

1. **Error Capture:** Automatic and manual error capture
2. **User Context:** User identification in error reports
3. **Breadcrumbs:** Track user actions leading to errors
4. **Tags & Context:** Categorize and add metadata to errors
5. **Performance Monitoring:** Track API response times
6. **Session Replay:** Record user sessions (configured but requires setup)

## Environment Variables

Required in `.env.local`:
```
NEXT_PUBLIC_SENTRY_DSN=your-sentry-dsn
```

Optional for source maps upload:
```
SENTRY_AUTH_TOKEN=your-auth-token
SENTRY_ORG=your-org-name
SENTRY_PROJECT=your-project-name
```

## Next Steps

1. Set up alerts in Sentry for different error types
2. Configure release tracking for deployment monitoring
3. Set up performance monitoring thresholds
4. Enable session replay for better debugging
5. Add custom dashboards for error analytics