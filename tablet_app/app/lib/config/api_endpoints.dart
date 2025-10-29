import '../services/config_service.dart';

/// API Endpoints Configuration
/// All API endpoints used by the TITO HR Attendance Kiosk app
class ApiEndpoints {
  // Base URL Configuration (Dynamic - managed by ConfigService)
  // You can change this in the app UI without modifying code
  static String get baseUrl => ConfigService().apiBaseUrl;

  // ============================================================================
  // KIOSK ENDPOINTS
  // ============================================================================
  
  /// Record kiosk attendance (handles QR scanning and attendance recording)
  /// Method: POST
  /// Body: { employee_id, photo, kiosk_location }
  /// Returns: Attendance record with employee info and action taken
  static const String kioskAttendance = '/attendance/kiosk/attendance';

  // ============================================================================
  // HEALTH & DEBUGGING
  // ============================================================================
  
  /// Health check endpoint
  /// Method: GET
  /// Returns: Server health status
  static const String health = '/health';
  
  // ============================================================================
  // HELPER METHODS
  // ============================================================================
  
  /// Get full URL for an endpoint
  static String getFullUrl(String endpoint) => '$baseUrl$endpoint';
  
  /// Get full URL with query parameters
  static String getFullUrlWithQuery(String endpoint, Map<String, String> params) {
    final uri = Uri.parse('$baseUrl$endpoint');
    final newUri = uri.replace(queryParameters: params);
    return newUri.toString();
  }
}

// ============================================================================
// API ENDPOINT DOCUMENTATION
// ============================================================================

/// Quick Reference Guide for API Endpoints
/// 
/// BASE URL: http://192.168.137.87:3000/api
/// 
/// KIOSK ENDPOINTS:
/// ================
/// 
/// 1. Kiosk Attendance Recording (Matches Web Client API)
///    POST /attendance/kiosk/attendance
///    Body: { 
///      employee_id: string,      // Employee ID from QR code scan
///      photo: string,            // Base64 encoded photo (required)
///      kiosk_location: string   // Location identifier (optional, defaults to "Main Office Kiosk")
///    }
///    Response: { 
///      success: true, 
///      message: "Clocked in successfully" | "Clocked out successfully",
///      data: { 
///        employee_name: string,
///        employee_id: string,
///        action: "clock_in" | "clock_out",
///        session: "morning" | "afternoon",
///        timestamp: string,
///        photo_path?: string,
///        ...attendance_record_data
///      },
///      timestamp: string
///    }
/// 
/// SESSION LOGIC:
/// ==============
/// - Server automatically determines session based on current time:
///   - 7:00 AM - 12:59 PM = "morning" session
///   - 1:00 PM - 6:59 PM = "afternoon" session
/// - Server automatically determines if it's clock-in or clock-out based on:
///   - Existing attendance records for the day
///   - Current session state
/// 
/// RESPONSE FORMAT:
/// ================
/// All API responses follow this format:
/// {
///   "success": true|false,
///   "message": "Optional message",
///   "data": { ... },  // Response data
///   "error": "ERROR_CODE", // Only on failure
///   "timestamp": "2025-01-20T10:30:00Z",
///   "requestId": "uuid"
/// }
/// 
/// NETWORK CONFIGURATION:
/// ======================
/// - Frontend (Vite): http://192.168.137.87:5173/
/// - Backend (Express): http://192.168.137.87:3000/
/// - Backend API: http://192.168.137.87:3000/api/
/// - Server listens on: 0.0.0.0:3000 (all network interfaces)
/// 
/// TESTING:
/// ========
/// Test connection:
///   curl http://192.168.137.87:3000/health
/// 
/// Test kiosk attendance (matches web client format):
///   curl -X POST http://192.168.137.87:3000/api/attendance/kiosk/attendance \
///     -H "Content-Type: application/json" \
///     -d '{"employee_id": "EMP001", "photo": "data:image/jpeg;base64,/9j/4AAQ...", "kiosk_location": "Main Office Kiosk"}'

