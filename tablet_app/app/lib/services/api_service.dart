import 'package:dio/dio.dart';
import '../config/api_endpoints.dart';
import 'config_service.dart';

/// Custom exception class for attendance-related errors
class AttendanceException implements Exception {
  final String message;
  final String code;
  final int? statusCode;
  final dynamic originalException;

  AttendanceException(
    this.message,
    this.code, {
    this.statusCode,
    this.originalException,
  });

  @override
  String toString() {
    return 'AttendanceException: $message (Code: $code${statusCode != null ? ', Status: $statusCode' : ''})';
  }
}

class ApiService {
  static String get baseUrl => ApiEndpoints.baseUrl;
  
  // Singleton pattern
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  
  late Dio _dio;
  final ConfigService _configService = ConfigService();
  
  ApiService._internal() {
    _initDio();
  }
  
  void _initDio() {
    _dio = Dio(BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      sendTimeout: const Duration(seconds: 10),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      followRedirects: true,
      maxRedirects: 5,
      validateStatus: (status) {
        return status != null && status < 500;
      },
    ));
  }
  
  /// Reinitialize Dio with new base URL
  void updateBaseUrl() {
    _initDio();
  }
  
  /// Test connection to server
  Future<bool> testConnection() async {
    try {
      // Create a temporary Dio instance without the /api/v1 prefix
      // because /health is at the root level
      final baseUrlWithoutApi = _configService.baseUrl;
      final tempDio = Dio(BaseOptions(
        baseUrl: baseUrlWithoutApi,
        connectTimeout: const Duration(seconds: 5),
        receiveTimeout: const Duration(seconds: 5),
        sendTimeout: const Duration(seconds: 5),
      ));
      
      final response = await tempDio.get('/health');
      
      // Check if response is successful
      return response.statusCode == 200 || response.statusCode == 503;
    } on DioException catch (e) {
      print('Connection test failed: ${e.type} - ${e.message}');
      return false;
    } catch (e) {
      print('Connection test error: $e');
      return false;
    }
  }

  /// Record kiosk attendance with retry mechanism
  /// This uses the exact same API format as the web client
  Future<Map<String, dynamic>> recordKioskAttendance({
    required String employeeId,
    required String photoBase64,
    String? kioskKey,
    int maxRetries = 2,
  }) async {
    int attempt = 0;
    AttendanceException? lastException;

    while (attempt <= maxRetries) {
      try {
        return await _recordKioskAttendanceInternal(
          employeeId: employeeId,
          photoBase64: photoBase64,
          kioskKey: kioskKey,
        );
      } on AttendanceException catch (e) {
        lastException = e;
        attempt++;
        
        // Don't retry for certain error types
        if (_shouldNotRetry(e.code)) {
          rethrow;
        }
        
        if (attempt <= maxRetries) {
          print('Attempt $attempt failed, retrying in ${attempt * 2} seconds...');
          await Future.delayed(Duration(seconds: attempt * 2));
        }
      }
    }
    
    // If all retries failed, throw the last exception
    throw lastException!;
  }

  /// Internal method for recording attendance (without retry logic)
  Future<Map<String, dynamic>> _recordKioskAttendanceInternal({
    required String employeeId,
    required String photoBase64,
    String? kioskKey,
  }) async {
    try {
      // Validate input parameters
      if (employeeId.isEmpty) {
        throw AttendanceException('Employee ID cannot be empty', 'INVALID_INPUT');
      }
      
      if (photoBase64.isEmpty) {
        throw AttendanceException('Photo is required for attendance recording', 'MISSING_PHOTO');
      }

      final requestBody = <String, dynamic>{
        'employee_id': employeeId,
        'photo': photoBase64,
      };

      print('Sending attendance request to: ${ApiEndpoints.kioskAttendance}');
      print('Request body: ${requestBody.keys.join(', ')}');

      // Build query parameters for kiosk key (matching web client)
      final queryParams = <String, dynamic>{};
      if (kioskKey != null && kioskKey.isNotEmpty) {
        queryParams['kiosk_key'] = kioskKey;
      }

      final response = await _dio.post(
        ApiEndpoints.kioskAttendance,
        data: requestBody,
        queryParameters: queryParams,
        options: Options(
          headers: {
            if (kioskKey != null && kioskKey.isNotEmpty)
              'X-Kiosk-Key': kioskKey, // Match web client header name
          },
        ),
      );

      print('Response status: ${response.statusCode}');
      print('Response data: ${response.data}');

      // Validate response
      if (response.statusCode == null || response.statusCode! < 200 || response.statusCode! >= 300) {
        throw AttendanceException(
          'Server returned error status: ${response.statusCode}',
          'SERVER_ERROR',
          statusCode: response.statusCode,
        );
      }

      // Check if response has required structure
      if (response.data == null) {
        throw AttendanceException('Server returned empty response', 'EMPTY_RESPONSE');
      }

      final responseData = response.data as Map<String, dynamic>;
      
      // Validate success field
      if (!responseData.containsKey('success')) {
        throw AttendanceException('Invalid server response format', 'INVALID_RESPONSE');
      }

      // Check if server reported success
      if (responseData['success'] != true) {
        final errorMessage = responseData['message'] ?? 'Attendance recording failed';
        final errorCode = responseData['error'] ?? 'UNKNOWN_ERROR';
        throw AttendanceException(errorMessage, errorCode);
      }

      // Validate required data fields
      if (!responseData.containsKey('data')) {
        throw AttendanceException('Server response missing attendance data', 'MISSING_DATA');
      }

      final data = responseData['data'] as Map<String, dynamic>;
      if (!data.containsKey('employee_id') || !data.containsKey('action')) {
        throw AttendanceException('Server response missing required fields', 'INCOMPLETE_DATA');
      }

      print('Attendance recorded successfully: ${data['action']} for ${data['employee_id']}');
      return responseData;

    } on DioException catch (e) {
      print('DioException: ${e.type} - ${e.message}');
      
      // Handle different types of DioExceptions
      switch (e.type) {
        case DioExceptionType.connectionTimeout:
        case DioExceptionType.sendTimeout:
        case DioExceptionType.receiveTimeout:
          throw AttendanceException(
            'Connection timeout. Please check your network and try again.',
            'TIMEOUT_ERROR',
            originalException: e,
          );
          
        case DioExceptionType.connectionError:
          throw AttendanceException(
            'Cannot connect to server. Please check your network connection.',
            'CONNECTION_ERROR',
            originalException: e,
          );
          
        case DioExceptionType.badResponse:
          final statusCode = e.response?.statusCode;
          final responseData = e.response?.data;
          
          if (statusCode == 404) {
            throw AttendanceException(
              'Server endpoint not found. Please contact administrator.',
              'ENDPOINT_NOT_FOUND',
              statusCode: statusCode,
              originalException: e,
            );
          } else if (statusCode == 500) {
            throw AttendanceException(
              'Server internal error. Please try again later.',
              'SERVER_ERROR',
              statusCode: statusCode,
              originalException: e,
            );
          } else if (responseData != null) {
            final errorMessage = responseData['message'] ?? 'Server error occurred';
            final errorCode = responseData['error'] ?? 'SERVER_ERROR';
            throw AttendanceException(
              errorMessage,
              errorCode,
              statusCode: statusCode,
              originalException: e,
            );
          } else {
            throw AttendanceException(
              'Server error (${statusCode}). Please try again.',
              'HTTP_ERROR',
              statusCode: statusCode,
              originalException: e,
            );
          }
          
        case DioExceptionType.cancel:
          throw AttendanceException(
            'Request was cancelled. Please try again.',
            'REQUEST_CANCELLED',
            originalException: e,
          );
          
        default:
          throw AttendanceException(
            'Network error: ${e.message}',
            'NETWORK_ERROR',
            originalException: e,
          );
      }
    } on AttendanceException {
      // Re-throw our custom exceptions
      rethrow;
    } catch (e) {
      print('Unexpected error: $e');
      throw AttendanceException(
        'Unexpected error occurred: $e',
        'UNEXPECTED_ERROR',
        originalException: e,
      );
    }
  }

  /// Check if error should not be retried
  bool _shouldNotRetry(String errorCode) {
    return [
      'INVALID_INPUT',
      'MISSING_PHOTO',
      'ENDPOINT_NOT_FOUND',
      'INVALID_RESPONSE',
      'MISSING_DATA',
      'INCOMPLETE_DATA',
    ].contains(errorCode);
  }

  /// Legacy method for backward compatibility - now uses the new single endpoint
  @Deprecated('Use recordKioskAttendance instead')
  Future<Map<String, dynamic>> verifyEmployeeByQR(String qrCode) async {
    // This method is deprecated but kept for backward compatibility
    // It now calls the new single endpoint
    return await recordKioskAttendance(
      employeeId: qrCode,
      photoBase64: 'data:image/jpeg;base64,placeholder', // Placeholder photo
    );
  }

  /// Legacy method for backward compatibility - now uses the new single endpoint
  @Deprecated('Use recordKioskAttendance instead')
  Future<Map<String, dynamic>> getNextExpectedSession(String employeeId) async {
    // This method is deprecated but kept for backward compatibility
    // The server now handles session logic automatically
    throw Exception('getNextExpectedSession is deprecated. Use recordKioskAttendance instead.');
  }

  /// Legacy method for backward compatibility - now uses the new single endpoint
  @Deprecated('Use recordKioskAttendance instead')
  Future<Map<String, dynamic>> getTodayAttendanceSummary(String employeeId) async {
    // This method is deprecated but kept for backward compatibility
    throw Exception('getTodayAttendanceSummary is deprecated. Use recordKioskAttendance instead.');
  }

  /// Legacy method for backward compatibility - now uses the new single endpoint
  @Deprecated('Use recordKioskAttendance instead')
  Future<Map<String, dynamic>> recordTimeBasedAttendance({
    required String employeeId,
    required String sessionType,
    String? location,
    String? qrCodeData,
    String? selfieUrl,
  }) async {
    // Convert legacy parameters to new format
    String photoBase64 = 'data:image/jpeg;base64,placeholder'; // Placeholder
    if (selfieUrl != null && selfieUrl.isNotEmpty) {
      // Convert file path to base64 (simplified - in real implementation you'd read the file)
      photoBase64 = 'data:image/jpeg;base64,<file_content>'; // Placeholder
    }
    
    return await recordKioskAttendance(
      employeeId: employeeId,
      photoBase64: photoBase64,
    );
  }
}

