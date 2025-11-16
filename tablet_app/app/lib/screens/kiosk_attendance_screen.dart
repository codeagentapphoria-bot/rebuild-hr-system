import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:intl/intl.dart';
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:ui';
import 'dart:math' as math;
import '../config/theme.dart';
import '../models/employee.dart';
import '../services/api_service.dart';
import '../services/config_service.dart';
import '../widgets/status_badge.dart';
import '../widgets/error_dialog.dart';
import 'qr_scanner_screen.dart';
import 'camera_capture_screen.dart';

enum KioskStep { scan, verify, capture, processing, complete }

class KioskAttendanceScreen extends StatefulWidget {
  const KioskAttendanceScreen({super.key});

  @override
  State<KioskAttendanceScreen> createState() => _KioskAttendanceScreenState();
}

class _KioskAttendanceScreenState extends State<KioskAttendanceScreen> {
  // State variables
  DateTime _currentTime = DateTime.now();
  KioskStep _currentStep = KioskStep.scan;
  bool _isProcessing = false;
  
  Employee? _currentEmployee;
  String? _scannedQRCode;
  String? _capturedPhotoPath;
  
  // Success state (errors now handled by dialogs)
  bool _showSuccess = false;
  
  // Services
  final ApiService _apiService = ApiService();
  final ConfigService _configService = ConfigService();
  
  // Timers
  Timer? _timeTimer;
  
  // URL Configuration
  final TextEditingController _urlController = TextEditingController();
  final TextEditingController _kioskKeyController = TextEditingController();
  bool _showUrlConfig = false;
  bool _isTestingConnection = false;
  String? _connectionStatus;

  @override
  void initState() {
    super.initState();
    _startTimers();
    _loadCurrentUrl();
  }

  @override
  void dispose() {
    _timeTimer?.cancel();
    _urlController.dispose();
    _kioskKeyController.dispose();
    super.dispose();
  }
  
  void _loadCurrentUrl() {
    // Extract IP:Port from full URL
    String baseUrl = _configService.baseUrl;
    baseUrl = baseUrl.replaceAll('http://', '').replaceAll('https://', '');
    _urlController.text = baseUrl;
    
    // Load kiosk key from config
    _configService.getConfig().then((config) {
      if (mounted) {
        _kioskKeyController.text = config['kioskKey'] ?? '';
      }
    }).catchError((e) {
      print('Error loading kiosk key: $e');
    });
  }

  void _startTimers() {
    _timeTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      setState(() {
        _currentTime = DateTime.now();
      });
    });
  }

  String _getGreeting() {
    final hour = _currentTime.hour;
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  String _getTimeStatus() {
    final hour = _currentTime.hour;
    final minute = _currentTime.minute;
    final currentMinutes = hour * 60 + minute;

    if (currentMinutes < 7 * 60) return 'Before Hours';
    if (currentMinutes >= 7 * 60 && currentMinutes < 12 * 60) return 'Morning Session';
    if (currentMinutes >= 12 * 60 && currentMinutes < 13 * 60) return 'Break Time';
    if (currentMinutes >= 13 * 60 && currentMinutes < 18 * 60) return 'Afternoon Session';
    return 'After Hours';
  }

  Color _getTimeStatusColor() {
    final status = _getTimeStatus();
    if (status == 'Break Time') return AppColors.breakOrange;
    if (status == 'Morning Session' || status == 'Afternoon Session') return AppColors.morningBlue;
    return Colors.grey.shade600;
  }

  IconData _getTimeStatusIcon() {
    final status = _getTimeStatus();
    if (status == 'Break Time') return Icons.coffee;
    return Icons.access_time;
  }

  Future<void> _handleQRScanned(String qrCode) async {
    // Prevent multiple rapid scans
    if (_isProcessing) return;
    
    setState(() {
      _isProcessing = true;
    });

    try {
      // Parse QR code - it might be JSON
      String qrCodeHash = qrCode;
      
      if (qrCode.trim().startsWith('{')) {
        // QR code is JSON, extract employeeId or use as hash
        try {
          final qrData = json.decode(qrCode);
          qrCodeHash = qrData['employeeId'] ?? qrCode;
        } catch (e) {
          qrCodeHash = qrCode;
        }
      }
      
      // Store QR code for later use in attendance recording
      _scannedQRCode = qrCodeHash;
      
      // Add a small delay to allow UI to update smoothly
      await Future.delayed(Duration(milliseconds: 200));
      
      if (mounted) {
        setState(() {
          _currentStep = KioskStep.capture; // Skip verify step - go directly to photo capture
          _isProcessing = false;
        });
        
        // Show success message briefly before proceeding to photo capture
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('QR Code scanned successfully! Please take your photo.'),
            duration: Duration(seconds: 2),
            backgroundColor: Colors.green,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isProcessing = false;
        });
        
        // Show error dialog
        await ErrorDialog.show(
          context: context,
          title: 'QR Code Error',
          message: 'Failed to process QR code. Please try again.',
          errorCode: 'QR_PROCESSING_ERROR',
          onRetry: () {
            _handleQRScanned(qrCode);
          },
          onCancel: () {
            _resetKiosk();
          },
        );
      }
    }
  }

  void _handleVerifyEmployee() {
    if (_currentEmployee != null) {
      setState(() {
        _currentStep = KioskStep.capture;
      });
    }
  }

  Future<void> _handlePhotoCaptured(String photoPath) async {
    print('Photo captured: $photoPath');
    
    // Prevent multiple rapid submissions
    if (_isProcessing) {
      print('Already processing, ignoring duplicate capture');
      return;
    }
    
    setState(() {
      _capturedPhotoPath = photoPath;
      _isProcessing = true;
    });

    try {
      print('Starting photo processing...');
      
      // Add a small delay to allow UI to update
      await Future.delayed(Duration(milliseconds: 100));
      
      // Show processing indicator
      if (mounted) {
        setState(() {
          _currentStep = KioskStep.processing;
        });
      }
      
      print('Calling _processAttendance...');
      await _processAttendance();
      print('Photo processing completed successfully');
    } catch (e) {
      print('Error in photo processing: $e');
      if (mounted) {
        setState(() {
          _isProcessing = false;
        });
        
        // Show error dialog
        await ErrorDialog.show(
          context: context,
          title: 'Attendance Error',
          message: 'Failed to record attendance. Please try again.',
          errorCode: 'ATTENDANCE_ERROR',
          onRetry: () {
            _processAttendance();
          },
          onCancel: () {
            _resetKiosk();
          },
        );
      }
    }
  }

  // Helper function to process image in isolate
  static Future<String> _processImageInIsolate(String imagePath) async {
    try {
      print('Processing image in isolate: $imagePath');
      final file = File(imagePath);
      if (!await file.exists()) {
        throw Exception('Captured photo file does not exist');
      }
      
      print('Reading file bytes...');
      final bytes = await file.readAsBytes();
      print('File size: ${bytes.length} bytes');
      
      print('Encoding to base64...');
      final base64String = base64Encode(bytes);
      print('Base64 length: ${base64String.length}');
      
      return 'data:image/jpeg;base64,$base64String';
    } catch (e) {
      print('Error in image processing isolate: $e');
      rethrow;
    }
  }

  Future<void> _processAttendance() async {
    print('_processAttendance called');
    
    if (_scannedQRCode == null) {
      throw Exception('Missing QR code information');
    }

    if (_capturedPhotoPath == null || _capturedPhotoPath!.isEmpty) {
      throw Exception('Missing photo');
    }

    // Check if kiosk key is configured
    final kioskKey = _configService.kioskKey;
    if (kioskKey.isEmpty) {
      throw AttendanceException(
        'KIOSK_KEY_MISSING',
        'Kiosk key is not configured. Please configure the kiosk key in settings.',
      );
    }

    try {
      print('Starting image processing with compute...');
      // Process image in isolate to prevent UI freezing with timeout
      final photoBase64 = await compute(_processImageInIsolate, _capturedPhotoPath!)
          .timeout(Duration(seconds: 30), onTimeout: () {
        print('Image processing timeout!');
        throw Exception('Image processing timeout');
      });
      print('Image processing completed, calling API...');

      // Call the API with the exact same format as the web client
      final response = await _apiService.recordKioskAttendance(
        employeeId: _scannedQRCode!, // Use QR code as employee ID (matches web client)
        photoBase64: photoBase64,
        kioskKey: kioskKey, // Pass kiosk key to API service
      );
      
      // Extract employee info from response
      final data = response['data'];
      if (data != null) {
        final employeeName = data['employee_name'] ?? '';
        final nameParts = employeeName.split(' ');
        _currentEmployee = Employee(
          id: data['employee_id'] ?? '',
          employeeId: data['employee_id'] ?? '',
          firstName: nameParts.isNotEmpty ? nameParts.first : '',
          lastName: nameParts.length > 1 ? nameParts.skip(1).join(' ') : '',
          position: 'Employee',
          departmentName: 'Unknown',
          status: 'active',
        );
      }
      
      setState(() {
        _currentStep = KioskStep.complete;
        _showSuccess = true;
        _isProcessing = false;
      });
      
      // Show success dialog
      await ErrorDialog.showSuccess(
        context: context,
        title: 'Success!',
        message: response['message'] ?? 'Attendance recorded successfully!',
        onOk: () {
          _resetKiosk();
        },
      );
    } on AttendanceException catch (e) {
      setState(() {
        _isProcessing = false;
      });
      
      // Show error dialog
      await ErrorDialog.show(
        context: context,
        title: 'Attendance Error',
        message: _getUserFriendlyErrorMessage(e),
        errorCode: e.code,
        onRetry: () {
          _processAttendance();
        },
        onCancel: () {
          _resetKiosk();
        },
        showRetryButton: !_isCriticalError(e.code),
      );
    } catch (e) {
      setState(() {
        _isProcessing = false;
      });
      
      // Show generic error dialog
      await ErrorDialog.show(
        context: context,
        title: 'Unexpected Error',
        message: 'An unexpected error occurred. Please try again.',
        errorCode: 'UNEXPECTED_ERROR',
        onRetry: () {
          _processAttendance();
        },
        onCancel: () {
          _resetKiosk();
        },
      );
    }
  }

  void _resetKiosk() {
    setState(() {
      _currentStep = KioskStep.scan;
      _currentEmployee = null;
      _capturedPhotoPath = null;
      _scannedQRCode = null;
      _showSuccess = false;
      _isProcessing = false;
    });
  }

  /// Get user-friendly error message from AttendanceException
  String _getUserFriendlyErrorMessage(AttendanceException e) {
    switch (e.code) {
      case 'CONNECTION_ERROR':
        return 'Cannot connect to server. Please check your network connection and try again.';
      case 'TIMEOUT_ERROR':
        return 'Connection timeout. Please check your network and try again.';
      case 'ENDPOINT_NOT_FOUND':
        return 'Server configuration error. Please contact administrator.';
      case 'SERVER_ERROR':
        return 'Server error occurred. Please try again later.';
      case 'INVALID_INPUT':
        return 'Invalid employee ID. Please scan your QR code again.';
      case 'MISSING_PHOTO':
        return 'Photo is required. Please take your photo again.';
      case 'INVALID_RESPONSE':
        return 'Server response error. Please try again.';
      case 'MISSING_DATA':
        return 'Server response incomplete. Please try again.';
      case 'INCOMPLETE_DATA':
        return 'Server data error. Please try again.';
      case 'REQUEST_CANCELLED':
        return 'Request was cancelled. Please try again.';
      case 'NETWORK_ERROR':
        return 'Network error. Please check your connection and try again.';
      case 'KIOSK_KEY_MISSING':
        return 'Kiosk key is not configured. Please configure the kiosk key in settings.';
      case 'UNEXPECTED_ERROR':
        return 'Unexpected error occurred. Please try again.';
      default:
        return e.message.isNotEmpty ? e.message : 'Attendance recording failed. Please try again.';
    }
  }

  /// Check if error is critical and needs longer display time
  bool _isCriticalError(String errorCode) {
    return [
      'ENDPOINT_NOT_FOUND',
      'SERVER_ERROR',
      'INVALID_RESPONSE',
      'MISSING_DATA',
      'INCOMPLETE_DATA',
      'KIOSK_KEY_MISSING',
    ].contains(errorCode);
  }
  
  Future<void> _saveUrlConfig() async {
    final url = _urlController.text.trim();
    if (url.isEmpty) {
      setState(() {
        _connectionStatus = '❌ Please enter a URL';
      });
      return;
    }
    
    setState(() {
      _isTestingConnection = true;
      _connectionStatus = null;
    });
    
    try {
      // Save both URL and kiosk key
      final kioskKey = _kioskKeyController.text.trim();
      await _configService.updateConfig({
        'baseUrl': url,
        'kioskKey': kioskKey,
      });
      _apiService.updateBaseUrl();
      
      // Test the connection
      setState(() {
        _connectionStatus = '⏳ Testing connection...';
      });
      
      final isConnected = await _apiService.testConnection();
      
      if (isConnected) {
        setState(() {
          _connectionStatus = '✅ Connected successfully!';
          _isTestingConnection = false;
        });
        
        // Show success message
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('✅ Connected to: ${_configService.baseUrl}'),
              backgroundColor: Colors.green,
              duration: const Duration(seconds: 3),
            ),
          );
        }
        
        // Auto-hide config panel after success
        await Future.delayed(const Duration(seconds: 2));
        if (mounted) {
          setState(() {
            _showUrlConfig = false;
            _connectionStatus = null;
          });
        }
      } else {
        setState(() {
          _connectionStatus = '❌ Cannot connect to server\nCheck IP address and network';
          _isTestingConnection = false;
        });
        
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('⚠️ URL saved but cannot connect to: ${_configService.baseUrl}'),
              backgroundColor: Colors.orange,
              duration: const Duration(seconds: 4),
              action: SnackBarAction(
                label: 'Details',
                textColor: Colors.white,
                onPressed: () {
                  // Show more details
                },
              ),
            ),
          );
        }
      }
    } catch (e) {
      setState(() {
        _connectionStatus = '❌ Error: ${e.toString()}';
        _isTestingConnection = false;
      });
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to update URL: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }
  
  Future<void> _resetUrlToDefault() async {
    setState(() {
      _isTestingConnection = true;
      _connectionStatus = '⏳ Resetting to default...';
    });
    
    await _configService.resetToDefault();
    _apiService.updateBaseUrl();
    _loadCurrentUrl();
    
    // Test connection
    final isConnected = await _apiService.testConnection();
    
    setState(() {
      _isTestingConnection = false;
      _connectionStatus = isConnected 
        ? '✅ Reset and connected!' 
        : '⚠️ Reset but cannot connect';
    });
    
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isConnected 
              ? '✅ Reset to default: ${_configService.baseUrl}'
              : '⚠️ Reset to default but cannot connect'
          ),
          backgroundColor: isConnected ? Colors.blue : Colors.orange,
          duration: const Duration(seconds: 2),
        ),
      );
    }
    
    // Clear status after delay
    await Future.delayed(const Duration(seconds: 2));
    if (mounted) {
      setState(() {
        _connectionStatus = null;
      });
    }
  }


  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final isTablet = size.shortestSide >= 600; // Tablet if shortest side >= 600
    final isCompactHeight = size.height < 720;
 
    return Scaffold(
      backgroundColor: AppColors.backgroundPrimary,
      body: Stack(
        children: [
          // Professional kiosk attendance background design
          Positioned.fill(
            child: Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    AppColors.backgroundPrimary,
                    AppColors.backgroundAccent,
                    AppColors.backgroundAccentAlt,
                  ],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ),
              ),
              child: Stack(
                children: [
                  // Professional pattern overlay
                  Positioned.fill(
                    child: CustomPaint(
                      painter: _KioskBackgroundPainter(isTablet: isTablet),
                    ),
                  ),
                  // Modern minimal background with soft geometric shapes
                  Positioned.fill(
                    child: CustomPaint(
                      painter: _SoftGeometricPainter(isTablet: isTablet),
                    ),
                  ),
                  // Soft geometric shapes - subtle depth
                  Positioned(
                    top: isTablet ? 60 : 45,
                    left: isTablet ? 50 : 40,
                    child: Container(
                      width: isTablet ? 200 : 150,
                      height: isTablet ? 200 : 150,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.buttonPrimary.withOpacity(0.06),
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: isTablet ? 80 : 60,
                    right: isTablet ? 60 : 45,
                    child: Container(
                      width: isTablet ? 180 : 135,
                      height: isTablet ? 180 : 135,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.morningBlue.withOpacity(0.06),
                      ),
                    ),
                  ),
                  Positioned(
                    top: isTablet ? 220 : 170,
                    right: isTablet ? 80 : 60,
                    child: Container(
                      width: isTablet ? 120 : 90,
                      height: isTablet ? 120 : 90,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(isTablet ? 24 : 18),
                        color: AppColors.buttonPrimary.withOpacity(0.05),
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: isTablet ? 150 : 120,
                    left: isTablet ? 70 : 55,
                    child: Container(
                      width: isTablet ? 140 : 105,
                      height: isTablet ? 140 : 105,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(isTablet ? 28 : 21),
                        color: AppColors.morningBlue.withOpacity(0.05),
                      ),
                    ),
                  ),
                  // Additional soft accents
                  Positioned(
                    top: isTablet ? 120 : 90,
                    left: isTablet ? 220 : 165,
                    child: Container(
                      width: isTablet ? 80 : 60,
                      height: isTablet ? 80 : 60,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.buttonPrimary.withOpacity(0.04),
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: isTablet ? 200 : 150,
                    right: isTablet ? 200 : 150,
                    child: Container(
                      width: isTablet ? 90 : 68,
                      height: isTablet ? 90 : 68,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(isTablet ? 18 : 14),
                        color: AppColors.morningBlue.withOpacity(0.04),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          // Main content
          Positioned.fill(
            child: SafeArea(
              child: Container(
                color: Colors.transparent, // Transparent to show background
                child: Padding(
                  padding: EdgeInsets.all(isTablet ? 12 : 10),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _buildHeader(context, isTablet, isCompactHeight),
                      SizedBox(height: isTablet ? 12 : 8),
                      Expanded(
                        child: _buildMainContent(context, isTablet, isCompactHeight),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: SafeArea(
              top: false,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _buildSettingsButton(context, isTablet),
                  if (_showUrlConfig) _buildUrlConfigSection(context, isTablet),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader(BuildContext context, bool isTablet, bool isCompactHeight) {
    final statusIconSize = isTablet ? 14.0 : (isCompactHeight ? 12.0 : 13.0);
    final statusFontSize = isTablet ? 12.0 : (isCompactHeight ? 10.5 : 11.0);
    final bottomSpacing = isTablet ? 6.0 : (isCompactHeight ? 4.0 : 5.0);
    
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          '${_getGreeting()}!  •  ${DateFormat('MMMM dd, yyyy').format(_currentTime)}  •  ${DateFormat('hh:mm:ss a').format(_currentTime)}',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppColors.textSecondary,
                fontSize: isTablet ? 13.0 : (isCompactHeight ? 11.0 : 12.0),
              ),
          textAlign: TextAlign.center,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        SizedBox(height: bottomSpacing),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              _getTimeStatusIcon(),
              size: statusIconSize,
              color: _getTimeStatusColor(),
            ),
            const SizedBox(width: 6),
            Text(
              _getTimeStatus(),
              style: TextStyle(
                fontSize: statusFontSize,
                color: _getTimeStatusColor(),
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildSuccessMessage() {
    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: StatusBadge(
        type: StatusType.success,
        message: 'Attendance Recorded Successfully!\n${_currentEmployee?.fullName ?? 'Employee'}',
      ),
    );
  }


  Widget _buildMainContent(BuildContext context, bool isTablet, bool isCompactHeight) {
    final screenWidth = MediaQuery.of(context).size.width;
    final panelRadius = isTablet ? 24.0 : 20.0;
    final horizontalPadding = isTablet ? 20.0 : (isCompactHeight ? 12.0 : 14.0);
    final verticalPadding = isTablet ? 20.0 : (isCompactHeight ? 14.0 : 16.0);
    
    // Make panel narrower to show side decorations - max 70% width, center it
    final maxPanelWidth = isTablet 
        ? math.min(screenWidth * 0.70, 900.0)
        : math.min(screenWidth * 0.80, 600.0);

    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxPanelWidth),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(panelRadius),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: Container(
              padding: EdgeInsets.symmetric(
                horizontal: horizontalPadding,
                vertical: verticalPadding,
              ),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.78),
                borderRadius: BorderRadius.circular(panelRadius),
                border: Border.all(
                  color: Colors.white.withOpacity(0.45),
                  width: 1.2,
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.08),
                    blurRadius: 30,
                    offset: const Offset(0, 18),
                  ),
                ],
              ),
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  // Decorative elements inside panel
                  Positioned(
                    top: -20,
                    left: -20,
                    child: Container(
                      width: isTablet ? 120 : 80,
                      height: isTablet ? 120 : 80,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: RadialGradient(
                          colors: [
                            AppColors.morningBlue.withOpacity(0.08),
                            Colors.transparent,
                          ],
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: -15,
                    right: -15,
                    child: Container(
                      width: isTablet ? 100 : 70,
                      height: isTablet ? 100 : 70,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: RadialGradient(
                          colors: [
                            AppColors.buttonPrimary.withOpacity(0.08),
                            Colors.transparent,
                          ],
                        ),
                      ),
                    ),
                  ),
                  // Main content
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    mainAxisSize: MainAxisSize.min,
                    children: [
              Align(
                alignment: Alignment.center,
                child: Container(
                  padding: EdgeInsets.symmetric(
                    horizontal: isTablet ? 16 : (isCompactHeight ? 12 : 14),
                    vertical: isTablet ? 8 : (isCompactHeight ? 6 : 7),
                  ),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        AppColors.buttonPrimary,
                        AppColors.buttonPrimary.withOpacity(0.85),
                      ],
                    ),
                    borderRadius: BorderRadius.circular(999),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.buttonPrimary.withOpacity(0.28),
                        blurRadius: 18,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _getStepIcon(_currentStep),
                        color: Colors.white,
                        size: isTablet ? 18 : 16,
                      ),
                      SizedBox(width: isTablet ? 8 : 6),
                      Text(
                        _getStepLabel(_currentStep),
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w600,
                          fontSize: isTablet ? 13 : 12,
                          letterSpacing: 0.4,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              SizedBox(height: isTablet ? 16 : (isCompactHeight ? 10 : 12)),
                      Expanded(
                        child: _buildCurrentStep(),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildCurrentStep() {
    switch (_currentStep) {
      case KioskStep.scan:
        return _buildScanStep();
      case KioskStep.verify:
        return _buildVerifyStep();
      case KioskStep.capture:
        return _buildCaptureStep();
      case KioskStep.processing:
        return _buildProcessingStep();
      case KioskStep.complete:
        return _buildCompleteStep();
    }
  }

  Widget _buildScanStep() {
    return QRScannerScreen(
      onQRScanned: _handleQRScanned,
      onCancel: _resetKiosk,
    );
  }

  Widget _buildVerifyStep() {
    if (_isProcessing) {
      return const Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Verifying employee information...'),
          ],
        ),
      );
    }

    if (_currentEmployee == null) {
      return StatusBadge(
        type: StatusType.error,
        message: 'Employee Not Found\nThe QR code could not be verified.',
        action: ElevatedButton(
          onPressed: _resetKiosk,
          child: const Text('Try Again'),
        ),
      );
    }

    return Column(
      children: [
        Text(
          'Verify Your Information',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 24),
        Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: Colors.blue.shade50,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.blue.shade200),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  CircleAvatar(
                    radius: 32,
                    backgroundColor: AppColors.buttonPrimary,
                    child: Text(
                      _currentEmployee!.initials,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _currentEmployee!.fullName,
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        Text(
                          _currentEmployee!.position,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                color: AppColors.textSecondary,
                              ),
                        ),
                        if (_currentEmployee!.departmentName != null)
                          Text(
                            _currentEmployee!.departmentName!,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              const Divider(),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Employee ID:',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  Text(
                    _currentEmployee!.employeeId,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          fontWeight: FontWeight.w500,
                        ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.blue.shade100,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ready to Record Attendance',
                      style: TextStyle(
                        fontWeight: FontWeight.w500,
                        color: Colors.blue,
                      ),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Please proceed to take your photo to complete the attendance recording.',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.blue,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: _resetKiosk,
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 20),
                ),
                child: const Text('No, Try Again'),
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: ElevatedButton(
                onPressed: _handleVerifyEmployee,
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 20),
                ),
                child: const Text('Yes, This is Me - Continue'),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildCaptureStep() {
    final size = MediaQuery.of(context).size;
    final isTablet = size.shortestSide >= 600;

    return LayoutBuilder(
      builder: (context, constraints) {
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (_currentEmployee != null) ...[
              Container(
                padding: EdgeInsets.all(isTablet ? 10 : 8),
                decoration: BoxDecoration(
                  color: Colors.blue.shade50,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.blue.shade200),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.person, color: Colors.blue.shade600, size: isTablet ? 18 : 16),
                    SizedBox(width: 6),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          _currentEmployee!.fullName,
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: isTablet ? 13 : 12,
                          ),
                        ),
                        Text(
                          'ID: ${_currentEmployee!.employeeId}',
                          style: TextStyle(
                            color: Colors.grey.shade600,
                            fontSize: isTablet ? 11 : 10,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              SizedBox(height: isTablet ? 10 : 8),
            ],
            Expanded(
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxHeight: constraints.hasBoundedHeight && constraints.maxHeight.isFinite
                      ? constraints.maxHeight
                      : double.infinity,
                  minHeight: 0,
                ),
                child: CameraCaptureScreen(
                  onPhotoCaptured: _handlePhotoCaptured,
                  onCancel: _resetKiosk,
                ),
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _buildProcessingStep() {
    return Column(
      children: [
        Text(
          'Processing Attendance...',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 24),
        CircularProgressIndicator(
          valueColor: AlwaysStoppedAnimation<Color>(
            Theme.of(context).colorScheme.primary,
          ),
        ),
        const SizedBox(height: 16),
        Text(
          'Please wait while we process your attendance record.',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
            color: Colors.grey.shade600,
          ),
          textAlign: TextAlign.center,
        ),
      ],
    );
  }

  Widget _buildCompleteStep() {
    return Column(
      children: [
        Text(
          'Attendance Recorded!',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 24),
        StatusBadge(
          type: StatusType.success,
          message: 'Success!\nYour attendance has been recorded successfully.',
          action: ElevatedButton(
            onPressed: _resetKiosk,
            child: const Text('Record Another Attendance'),
          ),
        ),
      ],
    );
  }

  Widget _buildSettingsButton(BuildContext context, bool isTablet) {
    return Align(
      alignment: Alignment.centerRight,
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: isTablet ? 16 : 12,
          vertical: 8,
        ),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.black.withOpacity(0.2),
            borderRadius: BorderRadius.circular(28),
          ),
          child: IconButton(
            onPressed: () {
              setState(() {
                _showUrlConfig = !_showUrlConfig;
              });
            },
            icon: Icon(
              Icons.settings,
              size: isTablet ? 24 : 20,
              color: Colors.grey.shade200,
            ),
            splashRadius: isTablet ? 28 : 24,
          ),
        ),
      ),
    );
  }

  Widget _buildUrlConfigSection(BuildContext context, bool isTablet) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.grey.shade100,
        border: Border(
          top: BorderSide(color: Colors.grey.shade300, width: 1),
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Configuration panel
          Container(
              padding: EdgeInsets.all(isTablet ? 16 : 12),
              decoration: BoxDecoration(
                color: Colors.white,
                border: Border(
                  top: BorderSide(color: Colors.grey.shade300, width: 1),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Enter API Base URL',
                    style: TextStyle(
                      fontSize: isTablet ? 14 : 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _urlController,
                    decoration: InputDecoration(
                      hintText: 'e.g., 192.168.1.1:3000',
                      labelText: 'IP Address:Port',
                      border: const OutlineInputBorder(),
                      contentPadding: EdgeInsets.symmetric(
                        horizontal: isTablet ? 16 : 12,
                        vertical: isTablet ? 12 : 10,
                      ),
                      suffixIcon: IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _urlController.clear();
                        },
                      ),
                    ),
                    keyboardType: TextInputType.url,
                    style: TextStyle(fontSize: isTablet ? 14 : 12),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Enter Kiosk Key (API Key)',
                    style: TextStyle(
                      fontSize: isTablet ? 14 : 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _kioskKeyController,
                    decoration: InputDecoration(
                      hintText: 'Enter kiosk API key from HR',
                      labelText: 'Kiosk Key',
                      border: const OutlineInputBorder(),
                      contentPadding: EdgeInsets.symmetric(
                        horizontal: isTablet ? 16 : 12,
                        vertical: isTablet ? 12 : 10,
                      ),
                      suffixIcon: IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _kioskKeyController.clear();
                        },
                      ),
                    ),
                    obscureText: true,
                    style: TextStyle(fontSize: isTablet ? 14 : 12),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'This key secures the kiosk. Only departments with valid keys can use this kiosk.',
                    style: TextStyle(
                      fontSize: isTablet ? 11 : 9,
                      color: Colors.grey.shade600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Current: ${_configService.apiBaseUrl}',
                    style: TextStyle(
                      fontSize: isTablet ? 12 : 10,
                      color: Colors.grey.shade600,
                    ),
                  ),
                  if (_connectionStatus != null) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: _connectionStatus!.startsWith('✅')
                            ? Colors.green.shade50
                            : _connectionStatus!.startsWith('❌')
                                ? Colors.red.shade50
                                : Colors.blue.shade50,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color: _connectionStatus!.startsWith('✅')
                              ? Colors.green.shade300
                              : _connectionStatus!.startsWith('❌')
                                  ? Colors.red.shade300
                                  : Colors.blue.shade300,
                        ),
                      ),
                      child: Row(
                        children: [
                          if (_isTestingConnection)
                            const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          else
                            Icon(
                              _connectionStatus!.startsWith('✅')
                                  ? Icons.check_circle
                                  : _connectionStatus!.startsWith('❌')
                                      ? Icons.error
                                      : Icons.info,
                              size: 16,
                              color: _connectionStatus!.startsWith('✅')
                                  ? Colors.green
                                  : _connectionStatus!.startsWith('❌')
                                      ? Colors.red
                                      : Colors.blue,
                            ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              _connectionStatus!,
                              style: TextStyle(
                                fontSize: isTablet ? 12 : 10,
                                color: _connectionStatus!.startsWith('✅')
                                    ? Colors.green.shade800
                                    : _connectionStatus!.startsWith('❌')
                                        ? Colors.red.shade800
                                        : Colors.blue.shade800,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _isTestingConnection ? null : _resetUrlToDefault,
                          icon: const Icon(Icons.refresh, size: 16),
                          label: const Text('Reset'),
                          style: OutlinedButton.styleFrom(
                            padding: EdgeInsets.symmetric(
                              vertical: isTablet ? 12 : 10,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        flex: 2,
                        child: ElevatedButton.icon(
                          onPressed: _isTestingConnection ? null : _saveUrlConfig,
                          icon: _isTestingConnection
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                                  ),
                                )
                              : const Icon(Icons.save, size: 16),
                          label: Text(_isTestingConnection ? 'Testing...' : 'Save & Test'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.buttonPrimary,
                            padding: EdgeInsets.symmetric(
                              vertical: isTablet ? 12 : 10,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '💡 Tip: Enter just the IP address and port (e.g., 192.168.1.100:3000). The protocol will be added automatically.',
                    style: TextStyle(
                      fontSize: isTablet ? 11 : 9,
                      color: Colors.grey.shade600,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildBrandBanner(BuildContext context, bool isTablet, bool isCompactHeight) {
    final pillPadding = EdgeInsets.symmetric(
      horizontal: isTablet ? 18 : (isCompactHeight ? 10 : 14),
      vertical: isTablet ? 6 : (isCompactHeight ? 3 : 5),
    );
    final horizontalPadding = isTablet ? 32.0 : (isCompactHeight ? 18.0 : 24.0);
    final verticalPadding = isTablet ? 28.0 : (isCompactHeight ? 16.0 : 22.0);
    final borderRadius = isTablet ? 32.0 : (isCompactHeight ? 20.0 : 24.0);

    final pillWidgets = [
      _HeaderPill(
        icon: Icons.qr_code_scanner,
        label: 'QR Ready',
        padding: pillPadding,
      ),
      _HeaderPill(
        icon: Icons.camera_alt_outlined,
        label: 'Photo Capture',
        padding: pillPadding,
      ),
      _HeaderPill(
        icon: Icons.lock,
        label: 'Secure Access',
        padding: pillPadding,
      ),
    ];

    final subtitle = isTablet
        ? 'Seamless check-ins, smart workforce visibility, and brand-consistent experience.'
        : isCompactHeight
            ? 'Fast, secure workforce check-ins.'
            : 'Seamless check-ins with brand-consistent experience.';

    final pillsToShowCount = isTablet || !isCompactHeight ? pillWidgets.length : 2;

    return Container(
      width: double.infinity,
      margin: EdgeInsets.symmetric(horizontal: isTablet ? 12 : 0),
      padding: EdgeInsets.symmetric(horizontal: horizontalPadding, vertical: verticalPadding),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [
            Color(0xFF1C2016),
            Color(0xFF2D3323),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(borderRadius),
      ),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          if (!isCompactHeight || isTablet)
            Positioned(
              top: -34,
              right: isTablet ? 40 : 18,
              child: Container(
                width: isTablet ? 180 : 110,
                height: isTablet ? 180 : 110,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.08),
                ),
              ),
            ),
          if (!isCompactHeight || isTablet)
            Positioned(
              bottom: -36,
              left: isTablet ? 60 : 18,
              child: Transform.rotate(
                angle: -0.3,
                child: Container(
                  width: isTablet ? 160 : 90,
                  height: isTablet ? 70 : 42,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(999),
                    color: Colors.white.withOpacity(0.06),
                  ),
                ),
              ),
            ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: isTablet ? 72 : (isCompactHeight ? 48 : 56),
                    height: isTablet ? 72 : (isCompactHeight ? 48 : 56),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: Colors.white.withOpacity(0.45),
                        width: 1.2,
                      ),
                      gradient: const LinearGradient(
                        colors: [
                          Color(0xFF3A3F32),
                          Color(0xFF1C1F16),
                        ],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                    ),
                    child: Icon(
                      Icons.how_to_reg,
                      color: Colors.white,
                      size: isTablet ? 34 : (isCompactHeight ? 24 : 28),
                    ),
                  ),
                  SizedBox(width: isTablet ? 18 : (isCompactHeight ? 12 : 14)),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'TITO HR Attendance Kiosk',
                          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                                color: Colors.white,
                                fontSize: isTablet ? 24 : (isCompactHeight ? 18 : 19),
                                fontWeight: FontWeight.w700,
                              ),
                        ),
                        SizedBox(height: isTablet ? 8 : (isCompactHeight ? 4 : 6)),
                        Text(
                          subtitle,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                color: Colors.white.withOpacity(0.82),
                                fontSize: isTablet ? 15 : (isCompactHeight ? 11.5 : 12.5),
                              ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: isTablet ? 22 : (isCompactHeight ? 14 : 18)),
              Wrap(
                spacing: isTablet ? 12 : (isCompactHeight ? 6 : 8),
                runSpacing: isTablet ? 8 : (isCompactHeight ? 6 : 8),
                children: pillWidgets.take(pillsToShowCount).toList(),
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _getStepLabel(KioskStep step) {
    switch (step) {
      case KioskStep.scan:
        return 'Step 1 • Scan ID';
      case KioskStep.verify:
        return 'Step 2 • Verify Details';
      case KioskStep.capture:
        return 'Step 3 • Capture Photo';
      case KioskStep.processing:
        return 'Step 4 • Processing';
      case KioskStep.complete:
        return 'Completed • Attendance Recorded';
    }
  }

  IconData _getStepIcon(KioskStep step) {
    switch (step) {
      case KioskStep.scan:
        return Icons.qr_code_2;
      case KioskStep.verify:
        return Icons.verified_user;
      case KioskStep.capture:
        return Icons.camera_alt;
      case KioskStep.processing:
        return Icons.sync;
      case KioskStep.complete:
        return Icons.check_circle;
    }
  }
}

class _HeaderPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final EdgeInsets padding;

  const _HeaderPill({
    required this.icon,
    required this.label,
    required this.padding,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.12),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          color: Colors.white.withOpacity(0.2),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            icon,
            color: Colors.white,
            size: 16,
          ),
          const SizedBox(width: 6),
          Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w500,
              letterSpacing: 0.2,
            ),
          ),
        ],
      ),
    );
  }
}

class _DecorativeBlob extends StatelessWidget {
  final double size;
  final List<Color> colors;

  const _DecorativeBlob({
    required this.size,
    required this.colors,
  });

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          gradient: RadialGradient(
            colors: colors,
          ),
          shape: BoxShape.circle,
        ),
      ),
    );
  }
}

class _KioskBackgroundPainter extends CustomPainter {
  final bool isTablet;

  _KioskBackgroundPainter({required this.isTablet});

  @override
  void paint(Canvas canvas, Size size) {
    // Minimal kiosk-appropriate pattern - very subtle
    // No distracting patterns, just clean background
    // All visual elements are handled by _KioskMinimalPainter
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _SoftGeometricPainter extends CustomPainter {
  final bool isTablet;

  _SoftGeometricPainter({required this.isTablet});

  @override
  void paint(Canvas canvas, Size size) {
    // Gentle abstract patterns - soft and minimal
    
    // Soft dot pattern - subtle texture
    final dotPaint = Paint()
      ..color = AppColors.buttonPrimary.withOpacity(0.03)
      ..style = PaintingStyle.fill;

    final dotSpacing = isTablet ? 120.0 : 90.0;
    final dotSize = isTablet ? 2.0 : 1.5;
    
    // Gentle dots scattered across background
    for (double x = dotSpacing; x < size.width; x += dotSpacing) {
      for (double y = dotSpacing; y < size.height; y += dotSpacing) {
        // Skip some dots for organic feel
        if ((x + y) % (dotSpacing * 2) == 0) {
          canvas.drawCircle(Offset(x, y), dotSize, dotPaint);
        }
      }
    }

    // Soft horizontal lines - gentle dividers
    final linePaint = Paint()
      ..color = AppColors.buttonPrimary.withOpacity(0.02)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.5;

    final lineSpacing = isTablet ? 180.0 : 140.0;
    
    // Subtle horizontal guide lines
    for (double y = lineSpacing; y < size.height; y += lineSpacing) {
      canvas.drawLine(
        Offset(size.width * 0.1, y),
        Offset(size.width * 0.9, y),
        linePaint,
      );
    }

    // Soft vertical accents - minimal structure
    final verticalPaint = Paint()
      ..color = AppColors.buttonPrimary.withOpacity(0.02)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.5;

    for (double x = lineSpacing; x < size.width; x += lineSpacing) {
      canvas.drawLine(
        Offset(x, size.height * 0.15),
        Offset(x, size.height * 0.85),
        verticalPaint,
      );
    }

    // Gentle corner accents - soft and minimal
    final cornerPaint = Paint()
      ..color = AppColors.buttonPrimary.withOpacity(0.04)
      ..style = PaintingStyle.fill;

    final cornerSize = isTablet ? 2.5 : 2.0;
    final cornerOffset = isTablet ? 30.0 : 25.0;

    // Soft corner dots
    canvas.drawCircle(Offset(cornerOffset, cornerOffset), cornerSize, cornerPaint);
    canvas.drawCircle(Offset(size.width - cornerOffset, cornerOffset), cornerSize, cornerPaint);
    canvas.drawCircle(Offset(cornerOffset, size.height - cornerOffset), cornerSize, cornerPaint);
    canvas.drawCircle(Offset(size.width - cornerOffset, size.height - cornerOffset), cornerSize, cornerPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

