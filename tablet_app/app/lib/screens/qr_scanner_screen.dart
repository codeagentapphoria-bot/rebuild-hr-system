import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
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
  
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initializeCamera();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Rebuild when orientation changes to ensure scanner updates
    if (controller != null) {
      setState(() {});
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
    final isCompactHeight = size.height < 720;

    double computedHeight = size.height * (isTablet ? 0.6 : (isCompactHeight ? 0.5 : 0.56));
    if (!computedHeight.isFinite || computedHeight <= 0) {
      computedHeight = isTablet ? 360.0 : 240.0;
    }

    final minScannerHeight = isTablet ? 340.0 : 220.0;
    final maxScannerHeight = isTablet ? size.height * 0.78 : size.height * 0.66;
    final scannerHeight = computedHeight.clamp(minScannerHeight, maxScannerHeight);
    final scannerSize = math.min(scannerHeight, size.width - (isTablet ? 48 : 32));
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
              height: scannerSize,
              width: scannerSize,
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
                              : Transform.rotate(
                                  angle: -90 * (math.pi / 180),
                                  alignment: Alignment.center,
                                  child: FittedBox(
                                    fit: BoxFit.cover,
                                    child: SizedBox(
                                      width: scannerSize,
                                      height: scannerSize,
                                      child: MobileScanner(
                                        controller: controller!,
                                        onDetect: _onDetect,
                                      ),
                                    ),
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
            padding: EdgeInsets.all(isTablet ? 16 : (isCompactHeight ? 10 : 12)),
            child: Column(
              children: [
                Text(
                  'Position your employee ID card QR code',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: isTablet ? 14 : (isCompactHeight ? 11.5 : 12),
                    color: Colors.grey,
                  ),
                ),
                SizedBox(height: isTablet ? 16 : (isCompactHeight ? 10 : 12)),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      onPressed: widget.onCancel,
                      icon: const Icon(Icons.close),
                      iconSize: isTablet ? 24 : 20,
                      tooltip: 'Cancel',
                    ),
                    SizedBox(width: isTablet ? 12 : 8),
                    IconButton(
                      onPressed: _isInitialized && !_hasError ? _switchCamera : null,
                      icon: const Icon(Icons.cameraswitch),
                      iconSize: isTablet ? 24 : 20,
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
  }
}

