import 'package:shared_preferences/shared_preferences.dart';

/// Configuration Service
/// Manages app configuration including dynamic API base URL and kiosk key
class ConfigService {
  static const String _baseUrlKey = 'api_base_url';
  static const String _kioskKeyKey = 'kiosk_key';
  static const String _defaultBaseUrl = 'http://192.168.137.87:3000';
  
  // Singleton pattern
  static final ConfigService _instance = ConfigService._internal();
  factory ConfigService() => _instance;
  ConfigService._internal();
  
  SharedPreferences? _prefs;
  String _cachedBaseUrl = _defaultBaseUrl;
  String _cachedKioskKey = '';
  
  /// Initialize the service
  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
    _cachedBaseUrl = _prefs?.getString(_baseUrlKey) ?? _defaultBaseUrl;
    _cachedKioskKey = _prefs?.getString(_kioskKeyKey) ?? '';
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
  
  /// Reset to default base URL and clear kiosk key
  Future<void> resetToDefault() async {
    _cachedBaseUrl = _defaultBaseUrl;
    _cachedKioskKey = '';
    await _prefs?.setString(_baseUrlKey, _defaultBaseUrl);
    await _prefs?.setString(_kioskKeyKey, '');
  }
  
  /// Check if using default URL
  bool get isDefaultUrl => _cachedBaseUrl == _defaultBaseUrl;
  
  /// Get kiosk key
  String get kioskKey => _cachedKioskKey;
  
  /// Get all configuration as a map
  Future<Map<String, String>> getConfig() async {
    if (_prefs == null) {
      await init();
    }
    return {
      'baseUrl': _cachedBaseUrl,
      'kioskKey': _cachedKioskKey,
    };
  }
  
  /// Update configuration with a map
  Future<void> updateConfig(Map<String, dynamic> config) async {
    if (config.containsKey('baseUrl')) {
      await setBaseUrl(config['baseUrl']);
    }
    if (config.containsKey('kioskKey')) {
      _cachedKioskKey = config['kioskKey'] ?? '';
      await _prefs?.setString(_kioskKeyKey, _cachedKioskKey);
    }
  }
}

