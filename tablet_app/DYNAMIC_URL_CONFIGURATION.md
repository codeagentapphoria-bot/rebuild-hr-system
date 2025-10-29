# Dynamic API URL Configuration

## Overview

The TITO Attendance Kiosk app now supports **dynamic API base URL configuration**, allowing you to change the server IP address and port without modifying the code. This feature is essential for testing on different networks.

## Features

✅ **Dynamic URL Management**: Change API base URL from the app UI  
✅ **Persistent Storage**: Configuration saved using SharedPreferences  
✅ **Easy Network Switching**: Test on different networks without code changes  
✅ **User-Friendly Interface**: Collapsible configuration panel at bottom of screen  
✅ **Auto-formatting**: Automatically adds `http://` protocol if not specified  
✅ **Reset to Default**: Quick reset button to restore default configuration  

---

## How to Use

### 1. Access Configuration Panel

At the bottom of the kiosk attendance screen, you'll see:
```
⚙️ API Configuration    192.168.137.87:3000    >
```

**Tap on this bar** to expand the configuration panel.

### 2. Enter New API URL

In the expanded panel, you'll see:
- **Text Field**: Enter your new IP address and port
  - Example: `192.168.1.100:3000`
  - Example: `10.0.2.2:3000` (for Android Emulator)
  - Example: `localhost:3000`

### 3. Save Configuration

- Click **"Save & Apply"** button to apply the new URL
- The app will automatically reconnect to the new server
- A success message will confirm the change

### 4. Reset to Default

If needed, click **"Reset Default"** to restore the original configuration:
- Default: `http://192.168.137.87:3000`

---

## Configuration Examples

### Local Network Testing
```
192.168.1.100:3000
```

### Android Emulator
```
10.0.2.2:3000
```

### iOS Simulator (Mac localhost)
```
localhost:3000
```

### Production Server
```
https://your-domain.com
```

---

## Technical Implementation

### Files Modified

1. **`lib/services/config_service.dart`** (NEW)
   - Manages configuration using SharedPreferences
   - Handles URL validation and formatting
   - Provides singleton access to configuration

2. **`lib/config/api_endpoints.dart`**
   - Changed from static constant to dynamic getter
   - Now reads from ConfigService

3. **`lib/services/api_service.dart`**
   - Added `updateBaseUrl()` method
   - Reinitializes Dio client when URL changes

4. **`lib/screens/kiosk_attendance_screen.dart`**
   - Added URL configuration UI at bottom
   - Collapsible panel with text input
   - Save and Reset functionality

5. **`lib/main.dart`**
   - Added ConfigService initialization on app startup

6. **`pubspec.yaml`**
   - Added `shared_preferences: ^2.2.2` dependency

### Architecture

```
┌─────────────────────────────────────┐
│  Kiosk Attendance Screen            │
│  ┌───────────────────────────────┐  │
│  │ URL Config Panel (Collapsible)│  │
│  │ • Text Input                  │  │
│  │ • Save Button                 │  │
│  │ • Reset Button                │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────┐
│  ConfigService (Singleton)           │
│  • SharedPreferences storage         │
│  • URL validation & formatting       │
│  • Default configuration             │
└─────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────┐
│  ApiEndpoints                        │
│  • Dynamic baseUrl getter            │
│  • Reads from ConfigService          │
└─────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────┐
│  ApiService (Dio Client)             │
│  • HTTP requests                     │
│  • Auto-reconnect on URL change      │
└─────────────────────────────────────┘
```

---

## URL Validation & Formatting

The configuration service automatically:

1. **Trims whitespace** from input
2. **Removes trailing slashes**
3. **Adds `http://` protocol** if not specified
4. **Appends `/api/v1`** to create full API URL

### Examples:

| Input | Stored | Full API URL |
|-------|--------|--------------|
| `192.168.1.1:3000` | `http://192.168.1.1:3000` | `http://192.168.1.1:3000/api/v1` |
| `https://example.com` | `https://example.com` | `https://example.com/api/v1` |
| `10.0.2.2:3000/` | `http://10.0.2.2:3000` | `http://10.0.2.2:3000/api/v1` |

---

## Testing Different Networks

### Scenario 1: Office Network
```
1. Connect tablet to office WiFi
2. Note the server IP (e.g., 192.168.1.100)
3. Open kiosk app
4. Tap "API Configuration"
5. Enter: 192.168.1.100:3000
6. Tap "Save & Apply"
7. Test attendance recording
```

### Scenario 2: Home Network
```
1. Connect tablet to home WiFi
2. Note the server IP (e.g., 192.168.0.50)
3. Change URL to: 192.168.0.50:3000
4. Save and test
```

### Scenario 3: Mobile Hotspot
```
1. Enable mobile hotspot on phone
2. Connect tablet and server laptop to hotspot
3. Find laptop IP (Settings → Network)
4. Update kiosk URL accordingly
```

---

## Troubleshooting

### Issue: "Failed to verify employee"

**Possible Causes:**
- Incorrect IP address
- Wrong port number
- Server not running
- Firewall blocking connection
- Different network

**Solution:**
1. Verify server is running: `http://YOUR_IP:3000/health`
2. Check firewall settings
3. Confirm both devices on same network
4. Try pinging the server IP

### Issue: Configuration not saving

**Solution:**
1. Ensure app has storage permissions
2. Try clearing app data and reconfiguring
3. Check for typos in URL

### Issue: "Connection timeout"

**Solution:**
1. Verify network connectivity
2. Test URL in browser first
3. Check if server is listening on all interfaces (0.0.0.0)
4. Increase timeout in `api_service.dart` if needed

---

## Default Configuration

The default base URL is:
```
http://192.168.137.87:3000
```

To change the default, modify `_defaultBaseUrl` in:
```dart
// lib/services/config_service.dart
static const String _defaultBaseUrl = 'http://192.168.137.87:3000';
```

---

## Benefits

### Before (Hard-coded URL)
❌ Must edit `api_endpoints.dart` to change URL  
❌ Requires rebuilding app for each network  
❌ Time-consuming for testing  
❌ Risk of committing wrong URLs  

### After (Dynamic URL)
✅ Change URL from app interface  
✅ No code changes required  
✅ Switch networks instantly  
✅ Configuration persists across app restarts  
✅ Easy to test on multiple networks  

---

## Security Notes

⚠️ **Important Security Considerations:**

1. **Production URLs**: For production, consider:
   - Using HTTPS instead of HTTP
   - Implementing URL validation
   - Restricting configuration access

2. **URL Storage**: URLs are stored in SharedPreferences
   - Plain text storage
   - Consider encryption for sensitive deployments

3. **Network Security**: Always ensure:
   - Server has proper authentication
   - Network traffic is encrypted (HTTPS)
   - API endpoints are secured

---

## Future Enhancements

Potential improvements:
- [ ] URL history/favorites
- [ ] QR code for quick configuration
- [ ] Network auto-discovery
- [ ] Connection status indicator
- [ ] Configuration profiles (dev/staging/prod)
- [ ] PIN protection for configuration changes
- [ ] Encrypted URL storage

---

## Support

For issues or questions:
1. Check server logs: `tablet_app/logs/`
2. Verify network connectivity
3. Review this documentation
4. Check API endpoint configuration in backend

---

**Last Updated**: January 2025  
**Version**: 1.0.0  
**Author**: TITO Development Team

