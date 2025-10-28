/**
 * Express Request Type Extensions
 * 
 * This file extends the Express Request interface to include custom properties
 * used throughout the HR Management System.
 */

declare global {
  namespace Express {
    interface Request {
      uploadedFiles?: Array<{
        originalName: string;
        filename: string;
        path: string;
        size: number;
        mimetype: string;
        uploadedAt: string;
      }>;
      kiosk?: {
        id: string;
        name: string;
        location?: string | null;
        api_key: string;
        is_active: boolean;
      };
    }
  }
}

export {};
