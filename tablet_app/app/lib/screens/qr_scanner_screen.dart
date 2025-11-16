import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:native_device_orientation/native_device_orientation.dart';
import '../widgets/error_dialog.dart';

class QRScannerScreen extends StatefulWidget {
  final Function(String) onQRScanned;
  final VoidCallback onCancel;

  const QRScannerScreen({
    super.key,
    required this.onQRScanned,
    required this.onCancel,
  });

  @override
  State<QRScannerScreen> createState() => _QRScannerScreenState();
}

class _QRScannerScreenState extends State<QRScannerScreen> with WidgetsBindingObserver {
  MobileScannerController? controller;
  
  bool _isScanned = false;
  bool _isInitialized = false;
  bool _hasError = false;
  CameraFacing _currentFacing = CameraFacing.front; // Default to front camera
  
  // Track stable orientation to prevent flickering
  NativeDeviceOrientation? _stableOrientation;
  double _currentRotation = 0;
  Timer? _orientationDebounceTimer;
  NativeDeviceOrientation? _pendingOrientation;
  EdgeInsets? _pendingPadding;
  
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // Initialize with default rotation for landscapeLeft
    _currentRotation = -90 * (math.pi / 180);
    _initializeCamera();
  }
  
  // Update orientation with debouncing to prevent flickering
  void _updateOrientation(NativeDeviceOrientation orientation, EdgeInsets padding) {
    // Store pending values
    _pendingOrientation = orientation;
    _pendingPadding = padding;
    
    // Cancel any existing timer
    _orientationDebounceTimer?.cancel();
    
    // Wait 150ms before updating to ensure orientation is stable
    _orientationDebounceTimer = Timer(const Duration(milliseconds: 150), () {
      if (!mounted || _pendingOrientation == null || _pendingPadding == null) return;
      
      final orientation = _pendingOrientation!;
      final padding = _pendingPadding!;
      
      // Determine which landscape side we're on
      final isLandscapeLeft = orientation == NativeDeviceOrientation.landscapeLeft ||
          (orientation != NativeDeviceOrientation.landscapeRight && padding.right > padding.left && padding.right > 0);
      final isLandscapeRight = orientation == NativeDeviceOrientation.landscapeRight ||
          (orientation != NativeDeviceOrientation.landscapeLeft && padding.left > padding.right && padding.left > 0);
      
      // Calculate target rotation
      double targetRotation = _currentRotation;
      if (isLandscapeLeft) {
        targetRotation = -90 * (math.pi / 180);
      } else if (isLandscapeRight) {
        targetRotation = 90 * (math.pi / 180);
      }
      
      // Only update if rotation actually changed
      final rotationChanged = (targetRotation - _currentRotation).abs() > 0.01;
      
      if (rotationChanged && mounted) {
        setState(() {
          _stableOrientation = orientation;
          _currentRotation = targetRotation;
        });
      }
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Orientation changes are handled by NativeDeviceOrientationReader
    // No need to force rebuild here to avoid freezes
  }


  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _orientationDebounceTimer?.cancel();
    controller?.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (controller == null) return;
    
    switch (state) {
      case AppLifecycleState.resumed:
        // Try to start camera if not already running
        controller!.start().catchError((e) {
          print('Error starting camera on resume: $e');
        });
        break;
      case AppLifecycleState.inactive:
      case AppLifecycleState.paused:
      case AppLifecycleState.detached:
        // Stop camera when app goes to background
        controller!.stop();
        break;
      case AppLifecycleState.hidden:
        break;
    }
  }


  Future<void> _initializeCamera() async {
    try {
      setState(() {
        _hasError = false;
        _isInitialized = false;
      });

      // Dispose old controller if exists
      await controller?.dispose();

      controller = MobileScannerController(
        detectionSpeed: DetectionSpeed.noDuplicates,
        facing: _currentFacing,
        torchEnabled: false,
        autoStart: false, // Start manually to ensure it's ready
        formats: const [BarcodeFormat.qrCode],
      );

      // Start the camera manually
      await controller!.start();

      // Wait a bit for camera to be ready
      if (mounted) {
        await Future.delayed(const Duration(milliseconds: 200));
        
        setState(() {
          _isInitialized = true;
        });
      }
    } catch (e) {
      print('Camera initialization error: $e');
      if (mounted) {
        setState(() {
          _hasError = true;
          _isInitialized = false;
        });
        
        // Show error dialog
        ErrorDialog.show(
          context: context,
          title: 'QR Scanner Error',
          message: 'Failed to initialize QR scanner: ${e.toString()}',
          errorCode: 'QR_SCANNER_INIT_ERROR',
          onRetry: () {
            _initializeCamera();
          },
          onCancel: () {
            widget.onCancel();
          },
        );
      }
    }
  }

  Future<void> _switchCamera() async {
    if (controller == null) return;
    
    setState(() {
      _currentFacing = _currentFacing == CameraFacing.back 
          ? CameraFacing.front 
          : CameraFacing.back;
      _isInitialized = false;
    });
    
    await controller!.stop();
    controller!.dispose();
    
    await _initializeCamera();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_isScanned) return;
    
    final List<Barcode> barcodes = capture.barcodes;
    
    if (barcodes.isNotEmpty) {
      final String? code = barcodes.first.rawValue;
      
      if (code != null && code.isNotEmpty) {
        setState(() {
          _isScanned = true;
        });
        widget.onQRScanned(code);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final isTablet = size.shortestSide >= 600;
    final isCompactHeight = size.height < 720;
    
    return LayoutBuilder(
      builder: (context, constraints) {
        // Calculate available height from constraints
        final availableHeight = constraints.hasBoundedHeight && constraints.maxHeight.isFinite
            ? constraints.maxHeight
            : size.height * (isTablet ? 0.6 : (isCompactHeight ? 0.5 : 0.56));
        
        // Calculate controls height (text + buttons + padding)
        final controlsPadding = isTablet ? 16.0 : (isCompactHeight ? 10.0 : 12.0);
        final textHeight = isTablet ? 20.0 : (isCompactHeight ? 18.0 : 19.0);
        final spacing = isTablet ? 16.0 : (isCompactHeight ? 10.0 : 12.0);
        final buttonHeight = isTablet ? 48.0 : 40.0;
        final controlsHeight = (controlsPadding * 2) + textHeight + spacing + buttonHeight;
        
        // Calculate scanner size to fit within available space
        final maxScannerSize = availableHeight - controlsHeight - 10; // -10 for safety margin
        final preferredMinSize = isTablet ? 300.0 : 200.0;
        // Ensure min doesn't exceed max - handle smaller screens gracefully
        final minScannerSize = math.min(preferredMinSize, maxScannerSize);
        final scannerSize = maxScannerSize.clamp(minScannerSize, maxScannerSize);
        final finalScannerSize = math.min(scannerSize, size.width - (isTablet ? 48 : 32));
        
        final borderRadiusValue = isTablet ? 18.0 : 16.0;
        final overlayPadding = isTablet ? 14.0 : 10.0;
        final innerBorderRadiusValue = math.max(borderRadiusValue - overlayPadding, 8.0);
        final outerBorderRadius = BorderRadius.circular(borderRadiusValue);
        final innerBorderRadius = BorderRadius.circular(innerBorderRadiusValue);
        
        return Container(
          decoration: BoxDecoration(
            color: Colors.transparent,
            borderRadius: BorderRadius.circular(12),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                height: finalScannerSize,
                width: finalScannerSize,
                child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned.fill(
                    child: ClipRRect(
                      borderRadius: outerBorderRadius,
                      child: _hasError
                          ? Container(
                              color: Colors.red.shade50,
                              child: Center(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      Icons.camera_alt_outlined,
                                      size: 64,
                                      color: Colors.red.shade400,
                                    ),
                                    const SizedBox(height: 16),
                                    Text(
                                      'Camera Error',
                                      style: TextStyle(
                                        fontSize: 18,
                                        fontWeight: FontWeight.bold,
                                        color: Colors.red.shade700,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    Text(
                                      'Unable to access camera',
                                      style: TextStyle(
                                        fontSize: 14,
                                        color: Colors.red.shade600,
                                      ),
                                    ),
                                    const SizedBox(height: 16),
                                    ElevatedButton(
                                      onPressed: _initializeCamera,
                                      child: const Text('Retry'),
                                    ),
                                  ],
                                ),
                              ),
                            )
                          : !_isInitialized || controller == null
                              ? Container(
                                  color: Colors.grey.shade100,
                                  child: const Center(
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        CircularProgressIndicator(),
                                        SizedBox(height: 16),
                                        Text(
                                          'Initializing Camera...',
                                          style: TextStyle(
                                            fontSize: 16,
                                            color: Colors.grey,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                )
                              : SizedBox(
                                  width: scannerSize,
                                  height: scannerSize,
                                  child: NativeDeviceOrientationReader(
                                    useSensor: false,
                                    builder: (context) {
                                      // Get current orientation and padding
                                      final orientation = NativeDeviceOrientationReader.orientation(context);
                                      final padding = MediaQuery.of(context).viewPadding;
                                      
                                      // Update orientation (with debouncing to prevent flickering)
                                      _updateOrientation(orientation, padding);
                                      
                                      // Use stable rotation value instead of recalculating
                                      // This prevents flickering from rapid orientation changes
                                      return Transform.rotate(
                                        angle: _currentRotation,
                                        alignment: Alignment.center,
                                        child: SizedBox(
                                          width: scannerSize,
                                          height: scannerSize,
                                          child: MobileScanner(
                                            controller: controller!,
                                            onDetect: _onDetect,
                                            fit: BoxFit.cover,
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                                ),
                    ),
                  ),
                  Positioned.fill(
                    child: Align(
                      alignment: Alignment.center,
                      child: Container(
                        margin: EdgeInsets.all(overlayPadding),
                        decoration: BoxDecoration(
                          borderRadius: innerBorderRadius,
                          border: Border.all(
                            color: Colors.white.withOpacity(0.9),
                            width: 2,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              ),
              Padding(
                padding: EdgeInsets.all(controlsPadding),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Position your employee ID card QR code',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: isTablet ? 13 : (isCompactHeight ? 11 : 11.5),
                        color: Colors.grey,
                      ),
                    ),
                    SizedBox(height: spacing),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          onPressed: widget.onCancel,
                          icon: const Icon(Icons.close),
                          iconSize: isTablet ? 22 : 18,
                          tooltip: 'Cancel',
                        ),
                        SizedBox(width: isTablet ? 10 : 6),
                        IconButton(
                          onPressed: _isInitialized && !_hasError ? _switchCamera : null,
                          icon: const Icon(Icons.cameraswitch),
                          iconSize: isTablet ? 22 : 18,
                          tooltip: _currentFacing == CameraFacing.back ? 'Front Camera' : 'Back Camera',
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

