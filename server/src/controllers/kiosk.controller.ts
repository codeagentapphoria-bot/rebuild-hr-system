import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { CustomError } from '../utils/errors';

export class KioskController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { query } = await import('../config/database/connection');
      const result = await query(
        'SELECT id, name, location, api_key, is_active, last_seen_at, last_ip_address, created_at, updated_at FROM kiosks ORDER BY created_at DESC'
      );
      res.status(200).json({
        success: true,
        data: result.rows,
        message: 'Kiosks fetched successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, location } = req.body;
      if (!name) throw new CustomError('name is required', 400);

      const apiKey = crypto.randomBytes(32).toString('hex');

      const { query } = await import('../config/database/connection');
      const result = await query(
        'INSERT INTO kiosks (name, location, api_key) VALUES ($1, $2, $3) RETURNING id, name, location, api_key, is_active, created_at, updated_at',
        [name, location || null, apiKey]
      );

      res.status(201).json({
        success: true,
        data: result.rows[0],
        message: 'Kiosk created successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { query } = await import('../config/database/connection');
      const result = await query(
        'SELECT id, name, location, api_key, is_active, last_seen_at, last_ip_address, created_at, updated_at FROM kiosks WHERE id = $1',
        [id]
      );
      if (result.rows.length === 0) throw new CustomError('Kiosk not found', 404);
      res.status(200).json({
        success: true,
        data: result.rows[0],
        message: 'Kiosk fetched successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { name, location, is_active } = req.body;
      const { query } = await import('../config/database/connection');
      const result = await query(
        'UPDATE kiosks SET name = COALESCE($1, name), location = COALESCE($2, location), is_active = COALESCE($3, is_active), updated_at = NOW() WHERE id = $4 RETURNING id, name, location, api_key, is_active, last_seen_at, last_ip_address, created_at, updated_at',
        [name ?? null, location ?? null, typeof is_active === 'boolean' ? is_active : null, id]
      );
      if (result.rows.length === 0) throw new CustomError('Kiosk not found', 404);
      res.status(200).json({
        success: true,
        data: result.rows[0],
        message: 'Kiosk updated successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { query } = await import('../config/database/connection');
      const result = await query('DELETE FROM kiosks WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) throw new CustomError('Kiosk not found', 404);
      res.status(200).json({
        success: true,
        message: 'Kiosk deleted successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  async regenerateKey(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const newKey = crypto.randomBytes(32).toString('hex');
      const { query } = await import('../config/database/connection');
      const result = await query(
        'UPDATE kiosks SET api_key = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, location, api_key, is_active, last_seen_at, last_ip_address, created_at, updated_at',
        [newKey, id]
      );
      if (result.rows.length === 0) throw new CustomError('Kiosk not found', 404);
      res.status(200).json({
        success: true,
        data: result.rows[0],
        message: 'Kiosk key regenerated successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
}

export const kioskController = new KioskController();


