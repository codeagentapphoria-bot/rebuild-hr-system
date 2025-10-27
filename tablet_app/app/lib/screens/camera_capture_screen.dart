import 'package:flutter/material.dart';
import 'package:camera/camera.dart';
import 'dart:io';
import '../widgets/error_dialog.dart';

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
  CameraController? _controller;
  Future<void>? _initializeControllerFuture;
  bool _isCameraInitialized = false;
  bool _isCapturing = false;
  bool _hasError = false;
  String? _errorMessage;
  String? _capturedImagePath;
  List<CameraDescription> _cameras = [];
  int _currentCameraIndex = 0;
  
  // Orientation handling
  Orientation? _currentOrientation;
  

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
      // Update image rotation when orientation changes
      if (_controller != null && _controller!.value.isInitialized) {
        _updateImageRotation();
      }
    }
  }


  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _controller?.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_controller == null) return;
    
    switch (state) {
      case AppLifecycleState.resumed:
        if (!_controller!.value.isInitialized) {
          _setupCamera(_currentCameraIndex);
        }
        break;
      case AppLifecycleState.inactive:
      case AppLifecycleState.paused:
      case AppLifecycleState.detached:
        _controller!.pausePreview();
        break;
      case AppLifecycleState.hidden:
        break;
    }
  }


  Future<void> _initializeCamera() async {
    try {
      setState(() {
        _hasError = false;
        _errorMessage = null;
      });

      _cameras = await availableCameras();
      
      if (_cameras.isEmpty) {
        setState(() {
          _hasError = true;
          _errorMessage = 'No cameras available';
        });
        return;
      }
      
      // Get front camera index if available
      _currentCameraIndex = _cameras.indexWhere(
        (camera) => camera.lensDirection == CameraLensDirection.front,
      );
      if (_currentCameraIndex == -1) {
        _currentCameraIndex = 0;
      }

      await _setupCamera(_currentCameraIndex);
    } catch (e) {
      if (mounted) {
        setState(() {
          _hasError = true;
          _errorMessage = e.toString();
        });
      }
    }
  }

  Future<void> _setupCamera(int cameraIndex) async {
    if (_cameras.isEmpty) return;

    _controller?.dispose();

    _controller = CameraController(
      _cameras[cameraIndex],
      ResolutionPreset.high,
      enableAudio: false,
      imageFormatGroup: ImageFormatGroup.jpeg,
    );

    try {
      _initializeControllerFuture = _controller!.initialize();
      await _initializeControllerFuture;

      // Set the proper image rotation based on current orientation
      if (_currentOrientation != null) {
        await _updateImageRotation();
      }

      if (mounted) {
        setState(() {
          _isCameraInitialized = true;
          _hasError = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _hasError = true;
          _errorMessage = e.toString();
          _isCameraInitialized = false;
        });
      }
    }
  }

  /// Update image rotation based on current orientation
  Future<void> _updateImageRotation() async {
    if (_controller == null || !_controller!.value.isInitialized) return;
    
    try {
      // The camera controller automatically handles image rotation
      // based on the device orientation when taking pictures
      // No additional configuration needed
    } catch (e) {
      print('Failed to update image rotation: $e');
    }
  }

  Future<void> _switchCamera() async {
    if (_cameras.length < 2) return;

    setState(() {
      _isCameraInitialized = false;
      _hasError = false;
      _currentCameraIndex = (_currentCameraIndex + 1) % _cameras.length;
    });

    await _setupCamera(_currentCameraIndex);
  }


  Future<void> _capturePhoto() async {
    if (_controller == null || !_controller!.value.isInitialized) {
      return;
    }

    setState(() {
      _isCapturing = true;
    });

    try {
      await _initializeControllerFuture;
      final image = await _controller!.takePicture();

      setState(() {
        _capturedImagePath = image.path;
        _isCapturing = false;
      });

      // Automatically proceed after capture
      Future.delayed(const Duration(milliseconds: 500), () {
        widget.onPhotoCaptured(image.path);
      });
    } catch (e) {
      setState(() {
        _isCapturing = false;
      });
      
      // Show error dialog
      await ErrorDialog.show(
        context: context,
        title: 'Camera Error',
        message: 'Failed to capture photo. Please try again.',
        errorCode: 'CAMERA_CAPTURE_ERROR',
        onRetry: () {
          _capturePhoto();
        },
        onCancel: () {
          widget.onCancel();
        },
      );
    }
  }


  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final isTablet = size.shortestSide >= 600;
    final cameraHeight = isTablet ? 400.0 : 300.0;
    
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
            height: cameraHeight,
            child: Stack(
              children: [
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
                            _errorMessage ?? 'Unable to access camera',
                            style: TextStyle(
                              fontSize: 14,
                              color: Colors.red.shade600,
                            ),
                            textAlign: TextAlign.center,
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
                else if (_isCameraInitialized && _capturedImagePath == null)
                  // Camera ready - let the camera controller handle orientation
                  CameraPreview(_controller!)
                else if (_capturedImagePath != null)
                  // Photo captured
                  Image.file(
                    File(_capturedImagePath!),
                    fit: BoxFit.cover,
                    width: double.infinity,
                    height: double.infinity,
                  )
                else
                  // Initializing camera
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
                  ),
                if (_capturedImagePath != null)
                  Container(
                    color: Colors.black.withValues(alpha: 0.5),
                    child: const Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.check_circle,
                            size: 64,
                            color: Colors.white,
                          ),
                          SizedBox(height: 16),
                          Text(
                            'Photo Captured!',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                const Text(
                  'Position your face in the camera frame',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.grey,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    IconButton.outlined(
                      onPressed: widget.onCancel,
                      icon: const Icon(Icons.close),
                      iconSize: 28,
                      tooltip: 'Cancel',
                    ),
                    if (_cameras.length > 1 && !_hasError)
                      IconButton.outlined(
                        onPressed: _isCameraInitialized && _capturedImagePath == null && !_hasError
                            ? _switchCamera
                            : null,
                        icon: const Icon(Icons.cameraswitch),
                        iconSize: 28,
                        tooltip: _cameras.isNotEmpty && _currentCameraIndex < _cameras.length
                            ? (_cameras[_currentCameraIndex].lensDirection == CameraLensDirection.front
                                ? 'Switch to Back Camera'
                                : 'Switch to Front Camera')
                            : 'Switch Camera',
                      ),
                    if (!_hasError)
                      IconButton.filled(
                        onPressed: _isCameraInitialized && !_isCapturing && _capturedImagePath == null && !_hasError
                            ? _capturePhoto
                            : null,
                        icon: _isCapturing 
                            ? const SizedBox(
                                width: 24,
                                height: 24,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Icon(Icons.camera_alt),
                        iconSize: 32,
                        tooltip: _isCapturing ? 'Capturing...' : 'Capture Photo',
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

