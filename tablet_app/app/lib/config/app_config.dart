/// App Configuration
/// This file contains all configurable settings for the TITO HR Attendance Kiosk app
/// 
/// NOTE: API endpoints are centralized in api_endpoints.dart
/// Update API base URL in: lib/config/api_endpoints.dart
class AppConfig {
  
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
  
  // Camera Configuration
  static const double cameraQuality = 0.8;
  static const int maxImageSizeKB = 5000;
  
  // Network Configuration
  static const int apiTimeoutSeconds = 30;
  static const bool enableLogging = true;
}

