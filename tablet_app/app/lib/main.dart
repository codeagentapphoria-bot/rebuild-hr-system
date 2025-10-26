import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'config/theme.dart';
import 'screens/kiosk_attendance_screen.dart';
import 'services/config_service.dart';

void main() async {
  // Allow all orientations - responsive to portrait and landscape
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize configuration service
  await ConfigService().init();
  
  // Set preferred orientations but don't force them
  // This helps with camera initialization in different orientations
  SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  
  // Add a small delay to ensure proper orientation handling
  await Future.delayed(const Duration(milliseconds: 100));
  
  runApp(const TitoKioskApp());
}

class TitoKioskApp extends StatelessWidget {
  const TitoKioskApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Attendance Kiosk',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: const KioskAttendanceScreen(), // Direct to screen - no loader
    );
  }
}

class AppInitializer extends StatefulWidget {
  const AppInitializer({super.key});

  @override
  State<AppInitializer> createState() => _AppInitializerState();
}

class _AppInitializerState extends State<AppInitializer> {
  @override
  void initState() {
    super.initState();
    // Navigate immediately after first frame
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (context) => const KioskAttendanceScreen(),
          ),
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Loading Attendance Kiosk...'),
          ],
        ),
      ),
    );
  }
}
