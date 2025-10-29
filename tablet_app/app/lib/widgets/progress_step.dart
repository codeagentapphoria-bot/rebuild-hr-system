import 'package:flutter/material.dart';
import '../config/theme.dart';

enum StepStatus { pending, active, completed }

class ProgressStep extends StatelessWidget {
  final int stepNumber;
  final String label;
  final StepStatus status;

  const ProgressStep({
    super.key,
    required this.stepNumber,
    required this.label,
    required this.status,
  });

  Color get backgroundColor {
    switch (status) {
      case StepStatus.pending:
        return Colors.grey.shade50;
      case StepStatus.active:
        return Colors.blue.shade50;
      case StepStatus.completed:
        return Colors.green.shade50;
    }
  }

  Color get borderColor {
    switch (status) {
      case StepStatus.pending:
        return Colors.transparent;
      case StepStatus.active:
        return Colors.blue.shade200;
      case StepStatus.completed:
        return Colors.green.shade200;
    }
  }

  Color get circleColor {
    switch (status) {
      case StepStatus.pending:
        return Colors.grey.shade300;
      case StepStatus.active:
        return AppColors.infoBlue;
      case StepStatus.completed:
        return AppColors.successGreen;
    }
  }

  Color get textColor {
    switch (status) {
      case StepStatus.pending:
        return Colors.grey.shade600;
      case StepStatus.active:
        return Colors.blue.shade800;
      case StepStatus.completed:
        return Colors.green.shade800;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: borderColor, width: 1),
      ),
      padding: const EdgeInsets.all(12),
      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: circleColor,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: status == StepStatus.completed
                  ? const Icon(
                      Icons.check,
                      color: Colors.white,
                      size: 20,
                    )
                  : Text(
                      stepNumber.toString(),
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                      ),
                    ),
            ),
          ),
          const SizedBox(width: 12),
          Text(
            label,
            style: TextStyle(
              color: textColor,
              fontWeight: FontWeight.w500,
              fontSize: 14,
            ),
          ),
        ],
      ),
    );
  }
}

