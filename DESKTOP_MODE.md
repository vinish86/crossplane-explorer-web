# Desktop Mode - Frontend Changes

> **Note**: This project is inspired by [crossview](https://github.com/corpobit/crossview).

## Auth Handling in Desktop Mode

The frontend has been updated to handle desktop mode (no authentication required).

### Changes Made to `src/presentation/providers/AppProvider.jsx`

**Problem**: The frontend was trying to check authentication via `/api/auth/check`, which doesn't exist in desktop mode.

**Solution**: Modified the auth check to detect desktop mode and automatically authenticate with an anonymous user.

### How It Works

1. Frontend attempts to call `/api/auth/check`
2. Backend returns 404 (endpoint doesn't exist in desktop mode)
3. Frontend detects 404 or auth-related errors
4. Frontend automatically creates a desktop user:
   ```javascript
   {
     username: 'desktop-user',
     role: 'user', 
     email: 'desktop@local'
   }
   ```
5. Frontend proceeds as if authenticated

### Error Detection

The following error conditions are treated as "desktop mode":
- HTTP 401 (Unauthorized)
- HTTP 403 (Forbidden)
- HTTP 404 (Not Found)
- "unauthorized" in error message
- "forbidden" in error message
- "not found" in error message

When any of these are detected, the frontend logs:
```
Desktop mode detected: Running without authentication
```

And automatically proceeds with the anonymous desktop user.

### User Experience

- **No login screen**: User bypasses authentication
- **Direct access**: Dashboard and all features immediately available
- **Username displayed**: Shows "desktop-user" in UI
- **No registration**: Registration flows are disabled
- **No SSO**: SSO flows are disabled

### Code Location

File: `src/presentation/providers/AppProvider.jsx`

Lines: 67-96 (useEffect for checkAuth)

### Testing

To verify desktop mode is working:

1. Start the server: `./crossplane-explorer-web app:serve`
2. Open http://localhost:3001 in browser
3. Check browser console - should see: "Desktop mode detected: Running without authentication"
4. Should see dashboard immediately without login screen
5. Should see "desktop-user" in top-right corner (if user display is implemented)

### Troubleshooting

If you see "Server Connection Error":
1. Make sure the server is running on port 3001
2. Check server logs for errors
3. Check browser console for network errors
4. Verify `/api/health` endpoint works: `curl http://localhost:3001/api/health`

If you're redirected to login page:
1. Rebuild the frontend: `npm run build`
2. Restart the server
3. Clear browser cache
4. Try in incognito/private mode

### Future Improvements

Possible enhancements for better desktop mode UX:

1. Add a visual indicator for desktop mode
2. Skip auth service entirely in desktop builds
3. Add environment variable to toggle between server/desktop mode
4. Remove login page completely from desktop builds

---

**Version**: Desktop Edition v1.0
**Date**: February 8, 2026
