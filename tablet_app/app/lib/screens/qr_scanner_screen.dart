import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'dart:io';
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
  CameraFacing _currentFacing = CameraFacing.back;
  
  // Orientation handling
  Orientation? _currentOrientation;
  double _rotationAngle = 0.0;
  

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initializeCamera();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final orientation = MediaQuery.of(context).orientation;
    if (_currentOrientation != orientation) {
      _currentOrientation = orientation;
      _updateRotationAngle();
    }
  }


  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    controller?.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (controller == null) return;
    
    switch (state) {
      case AppLifecycleState.resumed:
        controller!.start();
        break;
      case AppLifecycleState.inactive:
      case AppLifecycleState.paused:
      case AppLifecycleState.detached:
        controller!.stop();
        break;
      case AppLifecycleState.hidden:
        break;
    }
  }

  void _updateRotationAngle() {
    if (_currentOrientation == null) return;
    
    // Calculate rotation angle based on platform and orientation
    if (Platform.isAndroid) {
      switch (_currentOrientation) {
        case Orientation.portrait:
          _rotationAngle = 0.0;
          break;
        case Orientation.landscape:
          _rotationAngle = 90.0;
          break;
        default:
          _rotationAngle = 0.0;
      }
    } else if (Platform.isIOS) {
      switch (_currentOrientation) {
        case Orientation.portrait:
          _rotationAngle = 0.0;
          break;
        case Orientation.landscape:
          _rotationAngle = -90.0;
          break;
        default:
          _rotationAngle = 0.0;
      }
    }
    
    // Trigger rebuild when orientation changes
    if (mounted) {
      setState(() {});
    }
  }

  Future<void> _initializeCamera() async {
    try {
      setState(() {
        _hasError = false;
      });

      controller = MobileScannerController(
        detectionSpeed: DetectionSpeed.noDuplicates,
        facing: _currentFacing,
        torchEnabled: false,
      );

      await controller!.start();
      
      if (mounted) {
        setState(() {
          _isInitialized = true;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _hasError = true;
          _isInitialized = false;
        });
        
        // Show error dialog
        ErrorDialog.show(
          context: context,
          title: 'QR Scanner Error',
          message: 'Failed to initialize QR scanner. Please try again.',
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
    final scannerHeight = isTablet ? 400.0 : 300.0;
    final overlaySize = isTablet ? 300.0 : 250.0;
    
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            height: scannerHeight,
            child: Stack(
              children: [
                // Show scanner or loading/error state
                if (_hasError)
                  // Error state
                  Container(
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
                else if (!_isInitialized || controller == null)
                  // Loading state
                  Container(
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
                else
                  // Scanner ready with orientation-aware rotation
                  Transform.rotate(
                    angle: _rotationAngle * (3.14159 / 180), // Convert degrees to radians
                    child: MobileScanner(
                      controller: controller!,
                      onDetect: _onDetect,
                    ),
                  ),
                // Custom overlay - only show when scanner is ready
                if (_isInitialized && !_hasError && controller != null)
                  Center(
                    child: Container(
                      width: overlaySize,
                      height: overlaySize,
                      decoration: BoxDecoration(
                        border: Border.all(
                          color: Theme.of(context).colorScheme.primary,
                          width: 3,
                        ),
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Padding(
            padding: EdgeInsets.all(isTablet ? 16 : 12),
            child: Column(
              children: [
                Text(
                  'Position your employee ID card QR code',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: isTablet ? 14 : 12,
                    color: Colors.grey,
                  ),
                ),
                SizedBox(height: isTablet ? 16 : 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    IconButton.outlined(
                      onPressed: widget.onCancel,
                      icon: const Icon(Icons.close),
                      iconSize: 28,
                      tooltip: 'Cancel',
                    ),
                    IconButton.outlined(
                      onPressed: _isInitialized && !_hasError ? _switchCamera : null,
                      icon: const Icon(Icons.cameraswitch),
                      iconSize: 28,
                      tooltip: _currentFacing == CameraFacing.back ? 'Front Camera' : 'Back Camera',
                    ),
                    IconButton.outlined(
                      onPressed: _isInitialized && !_hasError && controller != null 
                          ? () => controller!.toggleTorch() 
                          : null,
                      icon: const Icon(Icons.flashlight_on),
                      iconSize: 28,
                      tooltip: 'Toggle Flash',
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

