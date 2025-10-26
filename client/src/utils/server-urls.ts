/**
 * Utility functions for handling server URLs and assets
 */

/**
 * Get the base server URL without the /api suffix
 * Used for static assets like images, uploads, etc.
 */
export const getServerBaseUrl = (): string => {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://192.168.1.45:3000/api';
  return apiBaseUrl.replace('/api', '');
};

/**
 * Get the full URL for a server asset (image, file, etc.)
 * @param assetPath - The path to the asset (e.g., '/uploads/kiosk-photos/image.jpg')
 * @returns Full URL to the asset
 */
export const getAssetUrl = (assetPath: string): string => {
  if (!assetPath) return '';
  
  // If it's already a full URL, return as is
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
    return assetPath;
  }
  
  // Ensure assetPath starts with /
  const normalizedPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  
  return `${getServerBaseUrl()}${normalizedPath}`;
};
