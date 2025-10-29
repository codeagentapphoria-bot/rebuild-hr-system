// This is a basic Flutter widget test for TITO HR Kiosk App

import 'package:flutter_test/flutter_test.dart';

import 'package:app/main.dart';

void main() {
  testWidgets('App launches successfully', (WidgetTester tester) async {
    // Build our app and trigger a frame.
    await tester.pumpWidget(const TitoKioskApp());

    // Verify that the app title is displayed
    expect(find.text('Attendance Kiosk'), findsOneWidget);
  });
}
