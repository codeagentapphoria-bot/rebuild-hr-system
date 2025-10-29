import { Router } from 'express';
import { kioskController } from '../controllers/kiosk.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// HR-only routes
router.use(jwtAuthMiddleware.authenticate as any);
router.use(jwtAuthMiddleware.requireRole(['hr']) as any);

router.get('/', kioskController.list.bind(kioskController));
router.get('/:id', kioskController.getById.bind(kioskController));
router.post('/', kioskController.create.bind(kioskController));
router.put('/:id', kioskController.update.bind(kioskController));
router.delete('/:id', kioskController.remove.bind(kioskController));
router.post('/:id/regenerate-key', kioskController.regenerateKey.bind(kioskController));

export default router;


