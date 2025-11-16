import 'dart:async';
import 'package:flutter/material.dart';
import 'package:camera/camera.dart';
import 'package:flutter/services.dart';
import 'dart:io';
import 'dart:math' as math;
import 'package:image/image.dart' as img;
import 'package:native_device_orientation/native_device_orientation.dart';

class CameraCaptureScreen extends StatefulWidget {
  final Function(String) onPhotoCaptured;
  final VoidCallback onCancel;

  const CameraCaptureScreen({
    super.key,
    required this.onPhotoCaptured,
    required this.onCancel,
  });

  @override
  State<CameraCaptureScreen> createState() => _CameraCaptureScreenState();
}

class _CameraCaptureScreenState extends State<CameraCaptureScreen> with WidgetsBindingObserver {
  CameraController? controller;
  List<CameraDescription> cameras = [];
  int selectedCamera = 0;
  bool isReady = false;
  bool isCapturing = false;
  String? capturedPath;
  
  // Track stable orientation to prevent flickering (same as QR scanner)
  double _currentRotation = -90 * (math.pi / 180);
  Timer? _orientationDebounceTimer;
  NativeDeviceOrientation? _pendingOrientation;
  EdgeInsets? _pendingPadding;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    setupCamera();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _orientationDebounceTimer?.cancel();
    controller?.dispose();
    super.dispose();
  }
  
  // Update orientation with debouncing to prevent flickering (same as QR scanner)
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
          _currentRotation = targetRotation;
        });
      }
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Orientation changes are handled by NativeDeviceOrientationReader with debouncing
    // No need to force rebuild here to avoid flickering
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (controller == null) return;
    
    if (state == AppLifecycleState.resumed) {
      // Reinitialize camera when app resumes to handle orientation changes
      if (!controller!.value.isInitialized) {
        setupCamera();
      }
    }
  }

  Future<void> setupCamera() async {
    try {
      cameras = await availableCameras();
      if (cameras.isEmpty) return;

      // Find front camera index (default to front camera)
      final frontCameraIndex = cameras.indexWhere((camera) => camera.lensDirection == CameraLensDirection.front);
      if (frontCameraIndex >= 0) {
        selectedCamera = frontCameraIndex;
      } else {
        // Fallback to first camera if no front camera found
        selectedCamera = 0;
      }

      controller = CameraController(
        cameras[selectedCamera],
        ResolutionPreset.medium,
        enableAudio: false,
        imageFormatGroup: ImageFormatGroup.jpeg,
      );

      await controller!.initialize();
      
      // Lock camera to portrait orientation - keeps camera upright in landscape mode
      // This ensures the camera stays normal (upright) even when app is locked to landscape
      await controller!.lockCaptureOrientation(DeviceOrientation.portraitUp);

      if (mounted) {
        setState(() => isReady = true);
      }
    } catch (e) {
      print('Camera error: $e');
      if (mounted) {
        setState(() {
          isReady = false;
        });
      }
    }
  }
  

  Future<void> capture() async {
    if (controller == null || !controller!.value.isInitialized) return;

    try {
      // Show loading state
      setState(() {
        isCapturing = true;
      });

      final photo = await controller!.takePicture();
      
      if (mounted) {
        // Rotate the captured image to correct orientation
        final rotatedImagePath = await _rotateImage(photo.path);
        
        setState(() {
          capturedPath = rotatedImagePath;
          isCapturing = false;
        });
        
        // Small delay to allow UI to update
        await Future.delayed(Duration(milliseconds: 100));
        
        if (mounted) {
          widget.onPhotoCaptured(rotatedImagePath);
        }
      }
    } catch (e) {
      print('Capture error: $e');
      if (mounted) {
        setState(() {
          isCapturing = false;
        });
      }
    }
  }

  void _resetCapture() {
    setState(() {
      capturedPath = null;
    });
  }
  void switchCam() {
    setState(() {
      isReady = false;
      selectedCamera = (selectedCamera + 1) % cameras.length;
    });
    setupCamera();
  }

  Future<String> _rotateImage(String imagePath) async {
    try {
      // Read the original image
      final file = File(imagePath);
      final bytes = await file.readAsBytes();
      
      // Decode the image
      final image = img.decodeImage(bytes);
      if (image == null) {
        print('Failed to decode image');
        return imagePath;
      }
      
      // Calculate rotation angle based on current camera orientation
      // Camera preview is rotated, so we need to counter-rotate the captured image
      // _currentRotation is in radians, convert to degrees for image rotation
      final rotationDegrees = (_currentRotation * 180 / math.pi).round();
      
      // The image needs to be rotated in the opposite direction to match preview
      // If preview is -90°, image needs +90°; if preview is +90°, image needs -90°
      final imageRotationAngle = -rotationDegrees;
      
      final rotatedImage = img.copyRotate(image, angle: imageRotationAngle);
      
      // Create a new file path for the rotated image
      final directory = file.parent;
      final fileName = file.path.split('/').last;
      final nameWithoutExt = fileName.split('.').first;
      final extension = fileName.split('.').last;
      final rotatedPath = '${directory.path}/${nameWithoutExt}_rotated.$extension';
      
      // Encode and save the rotated image
      final rotatedBytes = img.encodeJpg(rotatedImage);
      final rotatedFile = File(rotatedPath);
      await rotatedFile.writeAsBytes(rotatedBytes);
      
      print('Image rotated by $imageRotationAngle° and saved to: $rotatedPath');
      return rotatedPath;
    } catch (e) {
      print('Error rotating image: $e');
      // Return original path if rotation fails
      return imagePath;
    }
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final isTablet = size.shortestSide >= 600;

    return LayoutBuilder(
      builder: (context, constraints) {
        final screenHeight = MediaQuery.of(context).size.height;
        final availableHeight = constraints.hasBoundedHeight ? constraints.maxHeight : screenHeight * (isTablet ? 0.68 : 0.62);
        final controlsHeight = isTablet ? 110.0 : 96.0;
        final maxPreview = math.max(availableHeight - controlsHeight, 220.0);

        final baseMin = isTablet ? 320.0 : 240.0;
        final minPreview = math.min(baseMin, maxPreview);
        final desiredPreview = maxPreview * 0.85;
        final previewHeight = desiredPreview.clamp(minPreview, maxPreview);

        final controlsPadding = isTablet ? 18.0 : 14.0;
        final controlsSpacing = isTablet ? 20.0 : 14.0;

        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Camera View
              Container(
                height: previewHeight,
                width: double.infinity,
                decoration: const BoxDecoration(
                  color: Colors.black,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                ),
                child: ClipRRect(
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      if (!isReady || controller == null)
                        Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: const [
                              CircularProgressIndicator(color: Colors.white),
                              SizedBox(height: 16),
                              Text(
                                'Initializing Camera...',
                                style: TextStyle(color: Colors.white),
                              ),
                            ],
                          ),
                        )
                      else
                        Center(
                          child: AspectRatio(
                            aspectRatio: capturedPath != null
                                ? 3 / 4
                                : controller != null && controller!.value.isInitialized
                                    ? 1 / controller!.value.aspectRatio
                                    : 3 / 4,
                            child: capturedPath != null
                                ? Image.file(
                                    File(capturedPath!),
                                    fit: BoxFit.cover,
                                  )
                                : controller != null && controller!.value.isInitialized
                                    ? NativeDeviceOrientationReader(
                                        useSensor: false,
                                        builder: (context) {
                                          // Get current orientation and padding
                                          final orientation = NativeDeviceOrientationReader.orientation(context);
                                          final padding = MediaQuery.of(context).viewPadding;
                                          
                                          // Update orientation (with debouncing to prevent flickering)
                                          _updateOrientation(orientation, padding);
                                          
                                          // Use stable rotation value instead of hardcoded
                                          // This prevents flickering from rapid orientation changes
                                          return Transform.rotate(
                                            angle: _currentRotation,
                                            alignment: Alignment.center,
                                            child: CameraPreview(controller!),
                                          );
                                        },
                                      )
                                    : const Center(
                                        child: Text(
                                          'Camera not ready',
                                          style: TextStyle(color: Colors.white),
                                        ),
                                      ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              // Controls
              Padding(
                padding: EdgeInsets.fromLTRB(
                  controlsPadding,
                  controlsPadding,
                  controlsPadding,
                  controlsPadding + (isTablet ? 4 : 2),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: [
                        _buildControlButton(
                          icon: Icons.close,
                          label: 'Cancel',
                          onTap: widget.onCancel,
                          isTablet: isTablet,
                        ),
                        GestureDetector(
                          onTap: isReady && capturedPath == null && !isCapturing ? capture : null,
                          child: Container(
                            width: isTablet ? 86 : 74,
                            height: isTablet ? 86 : 74,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: isCapturing ? Colors.grey : Colors.blue,
                              border: Border.all(color: Colors.white, width: 4),
                            ),
                            child: isCapturing
                                ? const SizedBox(
                                    width: 30,
                                    height: 30,
                                    child: CircularProgressIndicator(
                                      color: Colors.white,
                                      strokeWidth: 3,
                                    ),
                                  )
                                : Icon(
                                    capturedPath != null ? Icons.check : Icons.camera_alt,
                                    color: Colors.white,
                                    size: isTablet ? 38 : 34,
                                  ),
                          ),
                        ),
                        if (cameras.length > 1)
                          _buildControlButton(
                            icon: Icons.flip_camera_ios,
                            label: 'Flip',
                            onTap: isReady && capturedPath == null ? switchCam : null,
                            isTablet: isTablet,
                          )
                        else
                          SizedBox(width: isTablet ? 56 : 48),
                      ],
                    ),
                    if (capturedPath != null) ...[
                      SizedBox(height: controlsSpacing),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                        children: [
                          _buildControlButton(
                            icon: Icons.refresh,
                            label: 'Retake',
                            onTap: capturedPath != null ? _resetCapture : null,
                            isTablet: isTablet,
                          ),
                          _buildControlButton(
                            icon: Icons.bolt,
                            label: 'Flash',
                            onTap: null, // Placeholder for future flash toggle
                            isTablet: isTablet,
                            disabled: true,
                          ),
                          SizedBox(width: isTablet ? 56 : 48),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildControlButton({
    required IconData icon,
    required String label,
    required bool isTablet,
    VoidCallback? onTap,
    bool disabled = false,
  }) {
    final isEnabled = onTap != null && !disabled;

    return Column(
      children: [
        InkWell(
          onTap: isEnabled ? onTap : null,
          borderRadius: BorderRadius.circular(12),
          child: Container(
            padding: EdgeInsets.all(isTablet ? 12 : 10),
            decoration: BoxDecoration(
              color: isEnabled ? Colors.grey.shade200 : Colors.grey.shade100,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              icon,
              size: isTablet ? 28 : 24,
              color: isEnabled ? Colors.black87 : Colors.grey,
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          style: TextStyle(
            fontSize: isTablet ? 12 : 10,
            color: isEnabled ? Colors.black87 : Colors.grey,
          ),
        ),
      ],
    );
  }
}

