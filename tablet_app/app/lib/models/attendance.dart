enum SessionType {
  morningIn,
  morningOut,
  afternoonIn,
  afternoonOut,
}

extension SessionTypeExtension on SessionType {
  String get value {
    switch (this) {
      case SessionType.morningIn:
        return 'morning_in';
      case SessionType.morningOut:
        return 'morning_out';
      case SessionType.afternoonIn:
        return 'afternoon_in';
      case SessionType.afternoonOut:
        return 'afternoon_out';
    }
  }

  String get label {
    switch (this) {
      case SessionType.morningIn:
        return 'Morning Clock In';
      case SessionType.morningOut:
        return 'Morning Clock Out';
      case SessionType.afternoonIn:
        return 'Afternoon Clock In';
      case SessionType.afternoonOut:
        return 'Afternoon Clock Out';
    }
  }

  String get description {
    switch (this) {
      case SessionType.morningIn:
        return 'Start your morning session';
      case SessionType.morningOut:
        return 'End your morning session';
      case SessionType.afternoonIn:
        return 'Start your afternoon session';
      case SessionType.afternoonOut:
        return 'End your afternoon session';
    }
  }

  static SessionType? fromString(String value) {
    switch (value) {
      case 'morning_in':
        return SessionType.morningIn;
      case 'morning_out':
        return SessionType.morningOut;
      case 'afternoon_in':
        return SessionType.afternoonIn;
      case 'afternoon_out':
        return SessionType.afternoonOut;
      default:
        return null;
    }
  }
}

class SessionDisplayInfo {
  final String label;
  final String description;
  final String timeWindow;

  SessionDisplayInfo({
    required this.label,
    required this.description,
    required this.timeWindow,
  });

  factory SessionDisplayInfo.fromJson(Map<String, dynamic> json) {
    return SessionDisplayInfo(
      label: json['label'] ?? '',
      description: json['description'] ?? '',
      timeWindow: json['timeWindow'] ?? '',
    );
  }
}

class NextSessionData {
  final SessionType? sessionType;
  final SessionDisplayInfo displayInfo;
  final bool canPerform;
  final String? reason;

  NextSessionData({
    this.sessionType,
    required this.displayInfo,
    required this.canPerform,
    this.reason,
  });

  factory NextSessionData.fromJson(Map<String, dynamic> json) {
    return NextSessionData(
      sessionType: json['sessionType'] != null
          ? SessionTypeExtension.fromString(json['sessionType'])
          : null,
      displayInfo: SessionDisplayInfo.fromJson(json['displayInfo'] ?? {}),
      canPerform: json['canPerform'] ?? false,
      reason: json['reason'],
    );
  }
}

class AttendanceRecord {
  final String id;
  final String employeeId;
  final DateTime timestamp;
  final String type; // 'clock_in' or 'clock_out'
  final String? location;
  final SessionType? sessionType;

  AttendanceRecord({
    required this.id,
    required this.employeeId,
    required this.timestamp,
    required this.type,
    this.location,
    this.sessionType,
  });

  factory AttendanceRecord.fromJson(Map<String, dynamic> json) {
    return AttendanceRecord(
      id: json['id'] ?? '',
      employeeId: json['employeeId'] ?? '',
      timestamp: DateTime.parse(json['timestamp']),
      type: json['type'] ?? '',
      location: json['location'],
      sessionType: json['sessionType'] != null
          ? SessionTypeExtension.fromString(json['sessionType'])
          : null,
    );
  }
}

class TodayAttendanceSummary {
  final int totalHours;
  final int morningHours;
  final int afternoonHours;
  final List<AttendanceRecord> sessions;

  TodayAttendanceSummary({
    required this.totalHours,
    required this.morningHours,
    required this.afternoonHours,
    required this.sessions,
  });

  factory TodayAttendanceSummary.fromJson(Map<String, dynamic> json) {
    return TodayAttendanceSummary(
      totalHours: json['totalHours'] ?? 0,
      morningHours: json['morningHours'] ?? 0,
      afternoonHours: json['afternoonHours'] ?? 0,
      sessions: (json['sessions'] as List<dynamic>?)
              ?.map((session) => AttendanceRecord.fromJson(session))
              .toList() ??
          [],
    );
  }
}

