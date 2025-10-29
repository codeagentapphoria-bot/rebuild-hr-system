import React, { useState, useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, CheckCircle, AlertCircle } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Input } from '../../components/ui/Input';
import { api } from '../../services/api';

export const KioskAttendance: React.FC = () => {
  const [employeeId, setEmployeeId] = useState('');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [scannedEmployee, setScannedEmployee] = useState<any>(null);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [scanError, setScanError] = useState<string | null>(null);
  const [kioskKey, setKioskKey] = useState<string | null>(null);
  const [cameraStreamingSupported, setCameraStreamingSupported] = useState<boolean>(true);
  const [scannerInitFailed, setScannerInitFailed] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scanAreaRef = useRef<HTMLDivElement>(null);
  const qrCodeScanner = useRef<Html5Qrcode | null>(null);
  const scannerRunningRef = useRef<boolean>(false);
  const queryClient = useQueryClient();

  // Update date/time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Kiosk attendance mutation
  const attendanceMutation = useMutation({
    mutationFn: (data: any) => {
      console.log('Submitting attendance:', data);
      return api.attendance.kioskAttendance(data, kioskKey || undefined);
    },
    onSuccess: async (response) => {
      console.log('Attendance submitted successfully:', response);
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      
      // Keep showing success message for 2 seconds, then restart
      setTimeout(async () => {
        // Reset state
        setEmployeeId('');
        setCapturedImage(null);
        setShowPhotoCapture(false);
        setScannedEmployee(null);
        
        // Restart scanner
        await startQRScanner();
      }, 2000);
    },
    onError: async (error: any) => {
      console.error('Error recording attendance:', error);
      
      // Keep showing error message for 2 seconds, then restart scanner
      setTimeout(async () => {
        // Reset state
        setEmployeeId('');
        setCapturedImage(null);
        setShowPhotoCapture(false);
        setScannedEmployee(null);
        
        // Restart scanner
        await startQRScanner();
      }, 2000);
    },
  });

  const handleSubmitAttendance = () => {
    if (!kioskKey) {
      console.error('Missing kiosk key');
      setScanError('Kiosk key missing. Use the registered kiosk URL.');
      return;
    }
    // Validation
    if (!employeeId) {
      console.error('Employee ID is required');
      return;
    }

    if (!capturedImage) {
      console.error('Please capture a photo before submitting');
      return;
    }

    const attendanceData = {
      employee_id: employeeId,
      photo: capturedImage,
    };

    attendanceMutation.mutate(attendanceData);
  };

  const capturePhoto = () => {
    console.log('Capture photo clicked', { 
      videoRef: !!videoRef.current, 
      canvasRef: !!canvasRef.current,
      cameraReady 
    });
    
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas.getContext('2d');
      
      console.log('Video dimensions:', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        videoReadyState: video.readyState,
        videoCurrentTime: video.currentTime
      });
      
      if (context && video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg');
        
        console.log('Image capture result:', {
          imageDataLength: imageData.length,
          imageDataPrefix: imageData.substring(0, 50),
          canvasWidth: canvas.width,
          canvasHeight: canvas.height
        });
        
        setCapturedImage(imageData);
        console.log('Photo captured successfully');
        
        // Stop the camera after capturing
        stopCamera();
      } else {
        console.error('Cannot capture photo:', {
          hasContext: !!context,
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          videoReadyState: video.readyState
        });
      }
    } else {
      console.error('Video or canvas ref not available');
    }
  };

  const startCamera = () => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            setCameraReady(true);
            console.log('Camera started successfully');
          };
        }
      })
      .catch((error) => {
        console.error('Error accessing camera:', error);
      });
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setCameraReady(false);
  };

  const startQRScanner = async () => {
    try {
      // Check camera streaming support and secure context
      const supportsMedia = typeof navigator !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
      const secure = (typeof window !== 'undefined' && !!window.isSecureContext) || isLocalhost;
      if (!supportsMedia || !secure) {
        setCameraStreamingSupported(false);
        setScanError('Camera streaming not supported or page not secure (use HTTPS or localhost). Use manual entry below.');
        return;
      }

      // Check if scanner is already running
      if (qrCodeScanner.current) {
        console.log('Scanner already running');
        return;
      }
      
      if (!scanAreaRef.current) return;
      
      const qrCodeId = "qr-reader";
      qrCodeScanner.current = new Html5Qrcode(qrCodeId);

      await qrCodeScanner.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 200, height: 200 }
        },
        async (decodedText) => {
          try {
            // Validate time first
            const now = new Date();
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();
            
            // Check if current time is within reasonable working hours (6 AM - 10 PM)
            if (currentHour < 6 || (currentHour >= 22 && currentMinute > 0)) {
              setScanError('Attendance recording is only allowed between 6:00 AM and 10:00 PM.');
              setTimeout(() => setScanError(null), 5000);
              return;
            }
            
            // Set employee ID and proceed to photo capture
            // Employee validation will happen on the backend when submitting attendance
            setEmployeeId(decodedText);
            setScannedEmployee({
              employee_id: decodedText,
              full_name: decodedText, // Will be validated on backend
              department_name: 'Pending'
            });
            setScanError(null); // Clear any previous errors
            await stopQRScanner();
            setShowPhotoCapture(true);
          } catch (error) {
            console.error('Error validating QR code:', error);
            setScanError('Invalid QR code. Please try again.');
            setTimeout(() => setScanError(null), 5000);
          }
        },
        () => {
          // Error handling is silent
        }
      );
      scannerRunningRef.current = true;
    } catch (error) {
      console.error('Error starting QR scanner:', error);
      setScannerInitFailed(true);
      setScanError('Error starting QR scanner. Use manual entry below.');
    }
  };

  const stopQRScanner = async () => {
    try {
      if (!qrCodeScanner.current || !scannerRunningRef.current) return;
      await qrCodeScanner.current.stop();
      qrCodeScanner.current.clear();
      qrCodeScanner.current = null;
      scannerRunningRef.current = false;
    } catch (error) {
      // Non-fatal: scanner might not be running
      console.warn('QR scanner not running; nothing to stop');
    }
  };

  // Start scanner on mount and cleanup on unmount
  useEffect(() => {
    // Determine camera streaming support and secure context once
    try {
      const supportsMedia = typeof navigator !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
      const secure = (typeof window !== 'undefined' && !!window.isSecureContext) || isLocalhost;
      setCameraStreamingSupported(!!(supportsMedia && secure));
    } catch {
      setCameraStreamingSupported(false);
    }

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      startQRScanner();
    }, 100);
    
    return () => {
      clearTimeout(timer);
      stopQRScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Read kiosk key from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const key = params.get('kiosk_key');
    if (key) {
      setKioskKey(key);
    } else {
      setScanError('Missing kiosk key. Please access this page using a registered kiosk URL.');
    }
  }, []);

  // Start camera when photo capture mode is shown
  useEffect(() => {
    if (showPhotoCapture) {
      // Add small delay to ensure video element is rendered
      const timer = setTimeout(() => {
        if (cameraStreamingSupported) {
          startCamera();
        }
      }, 200);
      
      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    } else {
      stopCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPhotoCapture]);

  return (
    <div className="min-h-screen bg-backgroundPrimary flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden">
        {/* Header */}
        <div className="bg-buttonPrimary text-white p-6 text-center">
          <h1 className="text-3xl font-bold mb-2">Employee Attendance Kiosk</h1>
          <p className="text-lg text-white">Scan your ID card QR code to record attendance</p>
        </div>

        <div className="p-8">
          {/* Debug: Kiosk Key Input */}
          <div className="mb-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <Input
                label="Kiosk Key (debug)"
                placeholder="Paste kiosk key here"
                value={kioskKey || ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  const extractFromRaw = (input: string): string => {
                    try {
                      const trimmed = input.trim();
                      if (!trimmed) return '';
                      if (/^https?:\/\//i.test(trimmed)) {
                        const u = new URL(trimmed);
                        const k = u.searchParams.get('kiosk_key');
                        return k || trimmed;
                      }
                      const m = trimmed.match(/kiosk_key=([^&\s]+)/i);
                      if (m) return decodeURIComponent(m[1]);
                      return trimmed;
                    } catch {
                      return input;
                    }
                  };
                  const normalized = extractFromRaw(raw);
                  setKioskKey(normalized);
                  if (normalized) setScanError(null);
                }}
              />
              <div className="md:col-span-2 text-sm text-textSecondary">
                For testing only. In production, use the registered kiosk URL with the key.
              </div>
            </div>
          </div>

          {!kioskKey && (
            <div className="mb-4">
              <Alert variant="error" title="Kiosk Not Authorized">
                Missing kiosk key. Ask HR to generate and use the kiosk link.
              </Alert>
            </div>
          )}
          {!showPhotoCapture ? (
            /* QR Code Scanner */
            <div className="space-y-4">
              {/* Date and Time Display */}
              <div className="bg-gray-100 rounded-lg p-3 flex items-center justify-between">
                <p className="text-lg font-bold text-textPrimary">
                  {currentDateTime.toLocaleDateString('en-US', { 
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
                <p className="text-lg font-bold text-buttonPrimary">
                  {currentDateTime.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>

              {/* QR Scanner with Error Side by Side */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* QR Scanner - takes 2 columns on medium screens and up */}
                <div className="md:col-span-2 border-2 border-buttonPrimary rounded-lg p-4 bg-gray-900 flex justify-center">
                  <div 
                    ref={scanAreaRef}
                    id="qr-reader"
                    style={{ maxWidth: '350px', width: '100%' }}
                  />
                </div>
                
                {/* Error Message - takes 1 column on medium screens and up */}
                {scanError && (
                  <div className="md:col-span-1 flex items-center">
                    <Alert variant="error" title="Scan Error">
                      {scanError}
                    </Alert>
                  </div>
                )}
              </div>
              
              {/* Manual fallback when camera not available or scanner failed */}
              {(!cameraStreamingSupported || scannerInitFailed) && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-textSecondary mb-3">
                    Camera streaming is unavailable. Enter your Employee ID manually and proceed.
                    Ensure this page is served via HTTPS or localhost and that camera permissions are allowed.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                    <Input
                      label="Employee ID (manual)"
                      placeholder="EMP-YYYY-0000001"
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                    />
                    <div className="md:col-span-2">
                      <Button
                        onClick={() => {
                          if (!employeeId) {
                            setScanError('Employee ID is required for manual entry.');
                            return;
                          }
                          setScannedEmployee({ employee_id: employeeId, full_name: employeeId });
                          setShowPhotoCapture(true);
                          setScanError(null);
                        }}
                      >
                        Proceed to Photo
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              
              <p className="text-center text-textSecondary text-sm">
                Position your ID card QR code within the frame
              </p>
            </div>
          ) : (
            /* Photo Capture Section */
            <div className="space-y-6">
              {/* Employee Details Card */}
              {scannedEmployee && (
                <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-2xl font-bold">
                          {scannedEmployee.full_name?.charAt(0) || '?'}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-textPrimary">{scannedEmployee.full_name || 'Unknown'}</h3>
                      <p className="text-textSecondary">Employee ID: {scannedEmployee.employee_id}</p>
                      {scannedEmployee.department_name && (
                        <p className="text-sm text-textSecondary">Department: {scannedEmployee.department_name}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              
              <div className="text-center">
                {!capturedImage ? (
                  <p className="text-textSecondary">Please position yourself in the camera frame</p>
                ) : (
                  <p className="text-textSecondary">Review your captured photo</p>
                )}
              </div>
              
              {/* Video Feed or Captured Image */}
              <div className="border-2 border-buttonPrimary rounded-lg p-4 bg-gray-900">
                {capturedImage ? (
                  <img
                    src={capturedImage}
                    alt="Captured photo"
                    className="w-full h-80 object-cover rounded"
                  />
                ) : (
                  <>
                    {cameraStreamingSupported ? (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-80 object-cover rounded"
                      />
                    ) : (
                      <div className="space-y-3">
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                setCapturedImage(reader.result);
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                          className="text-white"
                        />
                        <p className="text-sm text-textSecondary">Upload a photo as a fallback when camera is blocked.</p>
                      </div>
                    )}
                  </>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>

              {/* Action Buttons */}
              {capturedImage ? (
                <div className="space-y-4">
                  <div className="flex gap-4 justify-center">
                    <Button 
                      onClick={() => {
                        setCapturedImage(null);
                        startCamera();
                      }} 
                      variant="outline"
                      size="lg"
                    >
                      Retake Photo
                    </Button>
                    <Button 
                      onClick={handleSubmitAttendance} 
                      isLoading={attendanceMutation.isPending} 
                      size="lg"
                    >
                      <CheckCircle className="h-5 w-5 mr-2" />
                      Submit Attendance
                    </Button>
                  </div>
                  
                  {/* Loading, Success, or Error State */}
                  {attendanceMutation.isPending && (
                    <Alert variant="info" title="Processing...">
                      Recording attendance...
                    </Alert>
                  )}
                  
                  {attendanceMutation.isSuccess && (
                    <Alert variant="success" title="Attendance Recorded Successfully">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-5 w-5" />
                        <span>
                          Attendance recorded successfully
                        </span>
                      </div>
                    </Alert>
                  )}
                  
                  {attendanceMutation.isError && (
                    <Alert variant="error" title="Attendance Recording Failed">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-5 w-5" />
                        <span>Failed to record attendance. Please try again.</span>
                      </div>
                    </Alert>
                  )}
                </div>
              ) : (
                <div className="flex justify-center relative z-10">
                  <Button 
                    onClick={capturePhoto} 
                    size="lg" 
                    disabled={!cameraStreamingSupported || !cameraReady}
                    className="relative z-20"
                  >
                    <Camera className="h-5 w-5 mr-2" />
                    {!cameraStreamingSupported ? 'Camera Unavailable' : (cameraReady ? 'Capture Photo' : 'Loading Camera...')}
                  </Button>
                  {!cameraReady && (
                    <div className="absolute inset-0 flex items-center justify-center text-textSecondary">
                      Camera loading...
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
