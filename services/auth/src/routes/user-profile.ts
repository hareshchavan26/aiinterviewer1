import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { UserProfileService } from '../types';
import { authenticate } from '../middleware/auth';
import { logger, logApiRequest } from '../utils/logger';

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Only allow image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

export const createUserProfileRoutes = (userProfileService: UserProfileService): Router => {
  const router = Router();

  // Middleware to log API requests
  const logRequest = (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      logApiRequest(req.method, req.path, res.statusCode, duration, (req as any).userId);
    });
    next();
  };

  router.use(logRequest);
  router.use(authenticate); // All routes require authentication

  // Profile routes
  router.get('/profile', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const profile = await userProfileService.getProfile(userId);
      
      res.json({
        success: true,
        data: profile,
        message: 'Profile retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.put('/profile', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const profile = await userProfileService.updateProfile(userId, req.body);
      
      res.json({
        success: true,
        data: profile,
        message: 'Profile updated successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/profile', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      await userProfileService.deleteProfile(userId);
      
      res.json({
        success: true,
        message: 'Profile deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Preferences routes
  router.get('/preferences', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const preferences = await userProfileService.getPreferences(userId);
      
      res.json({
        success: true,
        data: preferences,
        message: 'Preferences retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.put('/preferences', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const preferences = await userProfileService.updatePreferences(userId, req.body);
      
      res.json({
        success: true,
        data: preferences,
        message: 'Preferences updated successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/preferences/reset', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const preferences = await userProfileService.resetPreferences(userId);
      
      res.json({
        success: true,
        data: preferences,
        message: 'Preferences reset to defaults successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Settings routes
  router.get('/settings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const settings = await userProfileService.getSettings(userId);
      
      res.json({
        success: true,
        data: settings,
        message: 'Settings retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.put('/settings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const settings = await userProfileService.updateSettings(userId, req.body);
      
      res.json({
        success: true,
        data: settings,
        message: 'Settings updated successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/settings/reset', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const settings = await userProfileService.resetSettings(userId);
      
      res.json({
        success: true,
        data: settings,
        message: 'Settings reset to defaults successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Profile picture routes
  router.get('/profile-picture', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const profilePicture = await userProfileService.getProfilePicture(userId);
      
      if (!profilePicture) {
        return res.status(404).json({
          success: false,
          message: 'Profile picture not found',
        });
      }
      
      res.json({
        success: true,
        data: profilePicture,
        message: 'Profile picture retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/profile-picture', upload.single('picture'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded',
        });
      }

      const profilePicture = await userProfileService.uploadProfilePicture(
        userId,
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
      
      res.json({
        success: true,
        data: profilePicture,
        message: 'Profile picture uploaded successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/profile-picture', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      await userProfileService.deleteProfilePicture(userId);
      
      res.json({
        success: true,
        message: 'Profile picture deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Complete user data route
  router.get('/complete', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const userData = await userProfileService.getCompleteUserData(userId);
      
      res.json({
        success: true,
        data: userData,
        message: 'Complete user data retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
};