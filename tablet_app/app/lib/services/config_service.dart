import 'package:shared_preferences/shared_preferences.dart';

/// Configuration Service
/// Manages app configuration including dynamic API base URL
class ConfigService {
  static const String _baseUrlKey = 'api_base_url';
  static const String _defaultBaseUrl = 'http://192.168.137.87:3000';
  
  // Singleton pattern
  static final ConfigService _instance = ConfigService._internal();
  factory ConfigService() => _instance;
  ConfigService._internal();
  
  SharedPreferences? _prefs;
  String _cachedBaseUrl = _defaultBaseUrl;
  
  /// Initialize the service
  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
    _cachedBaseUrl = _prefs?.getString(_baseUrlKey) ?? _defaultBaseUrl;
  }
  
  /// Get current base URL
  String get baseUrl => _cachedBaseUrl;
  
  /// Get full API URL (base URL + /api)
  String get apiBaseUrl => '$_cachedBaseUrl/api';
  
  /// Update base URL
  Future<void> setBaseUrl(String url) async {
    // Remove trailing slash if present
    String cleanUrl = url.trim();
    if (cleanUrl.endsWith('/')) {
      cleanUrl = cleanUrl.substring(0, cleanUrl.length - 1);
    }
    
    // Add http:// if no protocol specified
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = 'http://$cleanUrl';
    }
    
    _cachedBaseUrl = cleanUrl;
    await _prefs?.setString(_baseUrlKey, cleanUrl);
  }
  
  /// Reset to default base URL
  Future<void> resetToDefault() async {
    _cachedBaseUrl = _defaultBaseUrl;
    await _prefs?.setString(_baseUrlKey, _defaultBaseUrl);
  }
  
  /// Check if using default URL
  bool get isDefaultUrl => _cachedBaseUrl == _defaultBaseUrl;
}

