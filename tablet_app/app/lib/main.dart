import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'config/theme.dart';
import 'screens/kiosk_attendance_screen.dart';
import 'services/config_service.dart';

void main() async {
  // Allow all orientations - let the device handle camera naturally
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize configuration service
  await ConfigService().init();
  
  // Lock to landscape only for kiosk mode
  SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  
  runApp(const TitoKioskApp());
}

class TitoKioskApp extends StatelessWidget {
  const TitoKioskApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Attendance kiosk',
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
