# 🚀 Quick Setup Guide

## Step 1: Install Flutter
If you haven't already, install Flutter from https://flutter.dev/docs/get-started/install

## Step 2: Install Dependencies
```bash
cd tablet_app/app
flutter pub get
```

## Step 3: Configure Backend URL
Edit `lib/config/app_config.dart` and update the API URL:

```dart
static const String apiBaseUrl = 'http://YOUR_SERVER_IP:3001/api';
```

**Finding your server IP:**
- Windows: Open Command Prompt, type `ipconfig`, look for IPv4 Address
- Mac/Linux: Open Terminal, type `ifconfig`, look for inet address
- Example: `http://192.168.1.100:3001/api`

## Step 4: Add Permissions

### Android
Edit `android/app/src/main/AndroidManifest.xml` and add before `<application>`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

### iOS
Edit `ios/Runner/Info.plist` and add:

```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to capture employee selfies</string>
```

## Step 5: Run the App
```bash
flutter run
```

## 📱 Testing
1. Make sure your backend server is running
2. Connect your tablet or use an emulator
3. Run the app and test:
   - Scan a QR code from an employee ID card
   - Verify employee information
   - Capture a selfie
   - Check if attendance is recorded

## 🎉 You're Done!
The app should now be running on your tablet with the same design as the web application.

## ⚠️ Common Issues

**"Cannot connect to server"**
- Make sure the backend is running
- Check the IP address in `app_config.dart`
- Ensure tablet and server are on the same network

**"Camera permission denied"**
- Go to device Settings → Apps → TITO Kiosk → Permissions
- Enable Camera permission

**Build fails**
```bash
flutter clean
flutter pub get
flutter run
```

## 📞 Need Help?
Check the full README.md for detailed documentation.

