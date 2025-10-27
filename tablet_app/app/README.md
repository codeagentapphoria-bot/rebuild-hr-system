# TITO HR - Attendance Kiosk Tablet App

A Flutter-based tablet application for the TITO HR Management System's attendance kiosk functionality. This app provides a beautiful, intuitive interface for employees to clock in and out using QR code scanning and selfie capture.

## 🎨 Design Features

### Color Palette (Matching Web Application)
- **Text Primary**: `#0F0F0F` (Almost black)
- **Text Secondary**: `#6B7280` (Gray)
- **Background Primary**: `#FAF9EE` (Cream/off-white)
- **Background Secondary**: `#EEEEEE` (Light gray)
- **Button Primary**: `#181C14` (Dark gray/black)
- **Button Secondary**: `#F8FAFC` (Very light blue-gray)

### User Interface
- **Landscape Orientation**: Optimized for tablet screens
- **Real-time Clock**: Live date and time display
- **Online/Offline Status**: Connectivity indicator
- **Session Status**: Morning/Afternoon/Break time indicators
- **4-Step Process**:
  1. Scan QR Code
  2. Verify Identity
  3. Capture Photo
  4. Complete

## 📋 Prerequisites

- Flutter SDK (3.9.0 or higher)
- Dart SDK
- Android Studio / Xcode (for mobile development)
- Physical tablet device or emulator

## 🚀 Installation

### 1. Install Dependencies

```bash
cd tablet_app/app
flutter pub get
```

### 2. Configure API Endpoint

Edit `lib/config/app_config.dart`:

```dart
static const String apiBaseUrl = 'http://your-server-ip:3001/api';
```

**For local development:**
- Replace `localhost` with your computer's IP address
- Example: `http://192.168.1.100:3001/api`

**For production:**
- Use your production server URL
- Example: `https://api.your-domain.com/api`

### 3. Platform-Specific Configuration

#### Android

Add permissions to `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

#### iOS

Add permissions to `ios/Runner/Info.plist`:

```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to capture employee selfies for attendance verification</string>
<key>NSMicrophoneUsageDescription</key>
<string>This app needs microphone access for camera functionality</string>
```

## 🏃 Running the App

### Development Mode

```bash
flutter run
```

### Release Mode

```bash
# Android
flutter build apk --release

# iOS
flutter build ios --release
```

## 📱 Features

### 1. QR Code Scanner
- Scans employee ID card QR codes
- Automatic employee verification
- Error handling for invalid codes

### 2. Employee Verification
- Display employee information
- Show next expected session (Clock In/Out)
- Validation for session timing
- Last attendance record display

### 3. Selfie Capture
- Front-facing camera integration
- Photo preview before submission
- Automatic processing after capture

### 4. Attendance Recording
- Time-based attendance tracking
- Session type detection (Morning/Afternoon)
- Location tagging
- Offline queue support (planned)

### 5. Real-time Status
- Live clock display
- Online/Offline indicator
- Session status (Morning/Afternoon/Break)
- Progress tracking

## 🔧 Configuration

### App Configuration (`lib/config/app_config.dart`)

```dart
// API Configuration
static const String apiBaseUrl = 'http://localhost:3001/api';

// Kiosk Configuration
static const String kioskLocation = 'Main Office - Kiosk 1';
static const int autoResetSeconds = 5;

// Time Configuration
static const int morningStartHour = 7;
static const int morningEndHour = 12;
static const int breakStartHour = 12;
static const int breakEndHour = 13;
static const int afternoonStartHour = 13;
static const int afternoonEndHour = 18;
```

## 📂 Project Structure

```
lib/
├── config/
│   ├── theme.dart              # App theme and colors
│   └── app_config.dart         # Configuration settings
├── models/
│   ├── employee.dart           # Employee data model
│   └── attendance.dart         # Attendance data models
├── services/
│   └── api_service.dart        # API communication
├── screens/
│   ├── kiosk_attendance_screen.dart  # Main kiosk screen
│   ├── qr_scanner_screen.dart        # QR scanner
│   └── camera_capture_screen.dart    # Selfie capture
├── widgets/
│   ├── custom_card.dart        # Reusable card widget
│   ├── status_badge.dart       # Status message widget
│   └── progress_step.dart      # Progress indicator
└── main.dart                   # App entry point
```

## 🎯 Key Dependencies

- `mobile_scanner: ^5.2.3` - Modern QR code scanning (replaces deprecated qr_code_scanner)
- `camera: ^0.10.5+5` - Camera functionality for selfie capture
- `http: ^1.1.0` - HTTP requests
- `connectivity_plus: ^5.0.2` - Network status monitoring
- `intl: ^0.19.0` - Date/time formatting
- `permission_handler: ^11.1.0` - Permission management

## 🐛 Troubleshooting

### Camera Not Working
1. Check camera permissions in device settings
2. Ensure physical camera is available
3. Try restarting the app

### QR Scanner Not Detecting
1. Ensure good lighting
2. Position QR code within the scanning frame
3. Check camera permissions

### API Connection Issues
1. Verify backend server is running
2. Check `app_config.dart` for correct URL
3. Ensure device is on the same network (for local development)
4. Check firewall settings

### Build Issues
```bash
# Clean and rebuild
flutter clean
flutter pub get
flutter run
```

## 🔐 Security Notes

- All API communications should use HTTPS in production
- Camera and QR scanner permissions are required
- Selfie images are transmitted securely to the backend
- No sensitive data is stored locally on the device

## 📝 Testing

### Manual Testing Checklist
- [ ] QR code scanning works correctly
- [ ] Employee verification displays proper information
- [ ] Camera captures clear selfies
- [ ] Attendance records successfully
- [ ] Online/Offline status updates correctly
- [ ] Session status displays accurately
- [ ] Auto-reset works after completion
- [ ] Error messages display properly

## 🚀 Deployment

### Production Checklist
1. Update `apiBaseUrl` in `app_config.dart`
2. Test all functionality with production API
3. Build release APK/IPA
4. Test on physical tablet device
5. Configure kiosk mode (optional)
6. Set up device management (MDM)

### Kiosk Mode Setup (Android)
For dedicated kiosk devices, consider using Android's kiosk mode or third-party MDM solutions to:
- Lock device to this app only
- Disable home button
- Prevent app switching
- Auto-start on boot

## 📄 License

This application is part of the TITO HR Management System.

## 🤝 Support

For support and questions:
- Check the main TITO HR documentation
- Contact your system administrator
- Review backend API documentation

## 🔄 Version History

### Version 1.0.0 (Initial Release)
- QR code scanning
- Employee verification
- Selfie capture
- Time-based attendance recording
- Real-time status indicators
- Tablet-optimized interface
- Matching web application design

---

**Built with Flutter ❤️ for TITO HR Management System**
