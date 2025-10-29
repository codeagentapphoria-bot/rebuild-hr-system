import { Request, Response, NextFunction } from 'express';

export class KioskAuthMiddleware {
  async requireKioskKey(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Accept key via query param or header
      const kioskKey = (req.query.kiosk_key as string) || (req.headers['x-kiosk-key'] as string);

      if (!kioskKey) {
        res.status(401).json({
          success: false,
          error: { code: 'KIOSK_KEY_REQUIRED', message: 'kiosk_key is required' },
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { query } = await import('../../config/database/connection');

      const result = await query(
        'SELECT id, name, location, api_key, is_active FROM kiosks WHERE api_key = $1 LIMIT 1',
        [kioskKey]
      );

      if (result.rows.length === 0) {
        res.status(401).json({
          success: false,
          error: { code: 'INVALID_KIOSK_KEY', message: 'Invalid kiosk key' },
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const kiosk = result.rows[0];
      if (!kiosk.is_active) {
        res.status(403).json({
          success: false,
          error: { code: 'KIOSK_INACTIVE', message: 'Kiosk is inactive' },
          timestamp: new Date().toISOString(),
        });
        return;
      }

      // Attach kiosk to request for downstream use
      req.kiosk = kiosk;

      // Update last seen info (best-effort)
      const forwardedFor = (req.headers['x-forwarded-for'] as string) || '';
      const requesterIp = forwardedFor.split(',')[0].trim() || req.ip || null;
      try {
        await query(
          'UPDATE kiosks SET last_seen_at = NOW(), last_ip_address = $1 WHERE id = $2',
          [requesterIp, kiosk.id]
        );
      } catch (e) {
        // Do not block on telemetry updates
      }

      next();
    } catch (error) {
      next(error);
    }
  }
}

export const kioskAuthMiddleware = new KioskAuthMiddleware();


