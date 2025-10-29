import 'package:flutter/material.dart';
import '../config/theme.dart';

enum StatusType { success, error, warning, info }

class StatusBadge extends StatelessWidget {
  final String message;
  final StatusType type;
  final IconData? icon;
  final Widget? action;

  const StatusBadge({
    super.key,
    required this.message,
    required this.type,
    this.icon,
    this.action,
  });

  Color get backgroundColor {
    switch (type) {
      case StatusType.success:
        return Colors.green.shade50;
      case StatusType.error:
        return Colors.red.shade50;
      case StatusType.warning:
        return Colors.yellow.shade50;
      case StatusType.info:
        return Colors.blue.shade50;
    }
  }

  Color get borderColor {
    switch (type) {
      case StatusType.success:
        return Colors.green.shade200;
      case StatusType.error:
        return Colors.red.shade200;
      case StatusType.warning:
        return Colors.yellow.shade200;
      case StatusType.info:
        return Colors.blue.shade200;
    }
  }

  Color get textColor {
    switch (type) {
      case StatusType.success:
        return Colors.green.shade800;
      case StatusType.error:
        return Colors.red.shade800;
      case StatusType.warning:
        return Colors.yellow.shade800;
      case StatusType.info:
        return Colors.blue.shade800;
    }
  }

  Color get iconColor {
    switch (type) {
      case StatusType.success:
        return AppColors.successGreen;
      case StatusType.error:
        return AppColors.errorRed;
      case StatusType.warning:
        return AppColors.warningYellow;
      case StatusType.info:
        return AppColors.infoBlue;
    }
  }

  IconData get defaultIcon {
    switch (type) {
      case StatusType.success:
        return Icons.check_circle;
      case StatusType.error:
        return Icons.error;
      case StatusType.warning:
        return Icons.warning;
      case StatusType.info:
        return Icons.info;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: borderColor, width: 1),
      ),
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            icon ?? defaultIcon,
            size: 48,
            color: iconColor,
          ),
          const SizedBox(height: 16),
          Text(
            message,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 16,
              color: textColor,
              fontWeight: FontWeight.w500,
            ),
          ),
          if (action != null) ...[
            const SizedBox(height: 16),
            action!,
          ],
        ],
      ),
    );
  }
}

