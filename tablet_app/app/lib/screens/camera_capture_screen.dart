import 'package:flutter/material.dart';
import 'package:camera/camera.dart';
import 'package:flutter/services.dart';
import 'dart:io';
import 'package:image/image.dart' as img;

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

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    setupCamera();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    controller?.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Rebuild when orientation changes to ensure camera preview updates
    if (controller != null && controller!.value.isInitialized) {
      setState(() {});
    }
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
      
      // Rotate the image 90 degrees clockwise to correct orientation
      // The preview is rotated -90 degrees, so we need +90 degrees to get the final correct orientation
      final rotatedImage = img.copyRotate(image, angle: 90);
      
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
      
      print('Image rotated and saved to: $rotatedPath');
      return rotatedPath;
    } catch (e) {
      print('Error rotating image: $e');
      // Return original path if rotation fails
      return imagePath;
    }
  }

  @override
  Widget build(BuildContext context) {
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
            height: 350,
            width: double.infinity,
            decoration: BoxDecoration(
              color: Colors.black,
              borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
            ),
              child: Stack(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                  child: !isReady || controller == null
                      ? Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              CircularProgressIndicator(color: Colors.white),
                              SizedBox(height: 16),
                              Text(
                                'Initializing Camera...',
                                style: TextStyle(color: Colors.white),
                              ),
                            ],
                          ),
                        )
                      : capturedPath != null
                          ? Image.file(
                              File(capturedPath!),
                              fit: BoxFit.cover,
                              width: double.infinity,
                              height: double.infinity,
                            )
                          : controller!.value.isInitialized
                              ? Transform.rotate(
                                  angle: -90 * (3.14159 / 180), // -90 degrees to show normal orientation
                                  alignment: Alignment.center,
                                  child: CameraPreview(controller!),
                                )
                              : Center(
                                  child: Text(
                                    'Camera not ready',
                                    style: TextStyle(color: Colors.white),
                                  ),
                                ),
                ),
              ],
            ),
          ),

          // Controls
          Padding(
            padding: EdgeInsets.all(20),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                // Close Button
                IconButton(
                  onPressed: widget.onCancel,
                  icon: Icon(Icons.close, size: 30),
                  style: IconButton.styleFrom(
                    backgroundColor: Colors.grey.shade200,
                    padding: EdgeInsets.all(12),
                  ),
                ),

                // Capture Button
                GestureDetector(
                  onTap: isReady && capturedPath == null && !isCapturing ? capture : null,
                  child: Container(
                    width: 70,
                    height: 70,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: isCapturing ? Colors.grey : Colors.blue,
                      border: Border.all(color: Colors.white, width: 4),
                    ),
                    child: isCapturing
                        ? SizedBox(
                            width: 30,
                            height: 30,
                            child: CircularProgressIndicator(
                              color: Colors.white,
                              strokeWidth: 3,
                            ),
                          )
                        : capturedPath != null
                            ? Icon(Icons.check, color: Colors.white, size: 35)
                            : Icon(Icons.camera_alt, color: Colors.white, size: 35),
                  ),
                ),

                // Switch Button
                if (cameras.length > 1)
                  IconButton(
                    onPressed: isReady && capturedPath == null ? switchCam : null,
                    icon: Icon(Icons.flip_camera_ios, size: 30),
                    style: IconButton.styleFrom(
                      backgroundColor: Colors.grey.shade200,
                      padding: EdgeInsets.all(12),
                    ),
                  )
                else
                  SizedBox(width: 48),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

