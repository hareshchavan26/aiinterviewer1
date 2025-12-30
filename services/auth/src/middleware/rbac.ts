import { Request, Response, NextFunction } from 'express';
import {
  RoleService,
  AuthenticatedRequest,
  RequirePermissionOptions,
  RequireRoleOptions,
  InsufficientPermissionsError,
  UnauthorizedError,
  ForbiddenError,
} from '../types';
import { logger } from '../utils/logger';

export class RBACMiddleware {
  constructor(private roleService: RoleService) {}

  /**
   * Middleware to require specific permission
   */
  requirePermission(options: RequirePermissionOptions) {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        // Check if user is authenticated
        if (!req.user) {
          throw new UnauthorizedError('Authentication required');
        }

        const userId = req.user.id;
        const { permission, allowSelf, resource } = options;

        // Check if user is accessing their own resource (if allowSelf is true)
        if (allowSelf && resource) {
          const resourceUserId = this.extractUserIdFromResource(req, resource);
          if (resourceUserId === userId) {
            return next(); // Allow access to own resource
          }
        }

        // Check permission
        const hasPermission = await this.roleService.hasPermission(userId, permission);
        if (!hasPermission) {
          const userPermissions = await this.roleService.getUserPermissions(userId);
          throw new InsufficientPermissionsError(
            `Insufficient permissions. Required: ${permission}`,
            permission,
            userPermissions.allPermissions
          );
        }

        next();
      } catch (error) {
        logger.warn('Permission check failed', {
          userId: req.user?.id,
          permission: options.permission,
          error: error.message,
        });

        if (error instanceof UnauthorizedError) {
          return res.status(401).json({ error: error.message });
        }
        if (error instanceof InsufficientPermissionsError || error instanceof ForbiddenError) {
          return res.status(403).json({ 
            error: error.message,
            requiredPermission: options.permission,
          });
        }
        
        return res.status(500).json({ error: 'Internal server error' });
      }
    };
  }

  /**
   * Middleware to require any of the specified permissions
   */
  requireAnyPermission(permissions: string[]) {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        // Check if user is authenticated
        if (!req.user) {
          throw new UnauthorizedError('Authentication required');
        }

        const userId = req.user.id;

        // Check if user has any of the required permissions
        const hasAnyPermission = await this.roleService.hasAnyPermission(userId, permissions);
        if (!hasAnyPermission) {
          const userPermissions = await this.roleService.getUserPermissions(userId);
          throw new InsufficientPermissionsError(
            `Insufficient permissions. Required any of: ${permissions.join(', ')}`,
            permissions.join(', '),
            userPermissions.allPermissions
          );
        }

        next();
      } catch (error) {
        logger.warn('Permission check failed', {
          userId: req.user?.id,
          permissions,
          error: error.message,
        });

        if (error instanceof UnauthorizedError) {
          return res.status(401).json({ error: error.message });
        }
        if (error instanceof InsufficientPermissionsError || error instanceof ForbiddenError) {
          return res.status(403).json({ 
            error: error.message,
            requiredPermissions: permissions,
          });
        }
        
        return res.status(500).json({ error: 'Internal server error' });
      }
    };
  }

  /**
   * Middleware to require all specified permissions
   */
  requireAllPermissions(permissions: string[]) {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        // Check if user is authenticated
        if (!req.user) {
          throw new UnauthorizedError('Authentication required');
        }

        const userId = req.user.id;

        // Check if user has all required permissions
        const hasAllPermissions = await this.roleService.hasAllPermissions(userId, permissions);
        if (!hasAllPermissions) {
          const userPermissions = await this.roleService.getUserPermissions(userId);
          throw new InsufficientPermissionsError(
            `Insufficient permissions. Required all of: ${permissions.join(', ')}`,
            permissions.join(', '),
            userPermissions.allPermissions
          );
        }

        next();
      } catch (error) {
        logger.warn('Permission check failed', {
          userId: req.user?.id,
          permissions,
          error: error.message,
        });

        if (error instanceof UnauthorizedError) {
          return res.status(401).json({ error: error.message });
        }
        if (error instanceof InsufficientPermissionsError || error instanceof ForbiddenError) {
          return res.status(403).json({ 
            error: error.message,
            requiredPermissions: permissions,
          });
        }
        
        return res.status(500).json({ error: 'Internal server error' });
      }
    };
  }

  /**
   * Middleware to require specific role(s)
   */
  requireRole(options: RequireRoleOptions) {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        // Check if user is authenticated
        if (!req.user) {
          throw new UnauthorizedError('Authentication required');
        }

        const userId = req.user.id;
        const { roles, requireAll = false } = options;

        // Get user roles
        const userRoles = await this.roleService.getUserRoles(userId);
        const userRoleNames = userRoles.map(role => role.roleName);

        let hasRequiredRole = false;
        if (requireAll) {
          // User must have all specified roles
          hasRequiredRole = roles.every(role => userRoleNames.includes(role));
        } else {
          // User must have at least one of the specified roles
          hasRequiredRole = roles.some(role => userRoleNames.includes(role));
        }

        if (!hasRequiredRole) {
          throw new ForbiddenError(
            `Insufficient role. Required ${requireAll ? 'all' : 'any'} of: ${roles.join(', ')}`
          );
        }

        next();
      } catch (error) {
        logger.warn('Role check failed', {
          userId: req.user?.id,
          requiredRoles: options.roles,
          requireAll: options.requireAll,
          error: error.message,
        });

        if (error instanceof UnauthorizedError) {
          return res.status(401).json({ error: error.message });
        }
        if (error instanceof ForbiddenError) {
          return res.status(403).json({ 
            error: error.message,
            requiredRoles: options.roles,
          });
        }
        
        return res.status(500).json({ error: 'Internal server error' });
      }
    };
  }

  /**
   * Middleware to check if user can access their own resource or has admin permission
   */
  requireSelfOrPermission(permission: string, userIdParam: string = 'userId') {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        // Check if user is authenticated
        if (!req.user) {
          throw new UnauthorizedError('Authentication required');
        }

        const userId = req.user.id;
        const targetUserId = req.params[userIdParam];

        // Allow if user is accessing their own resource
        if (userId === targetUserId) {
          return next();
        }

        // Otherwise, check if user has the required permission
        const hasPermission = await this.roleService.hasPermission(userId, permission);
        if (!hasPermission) {
          throw new ForbiddenError('Access denied');
        }

        next();
      } catch (error) {
        logger.warn('Self or permission check failed', {
          userId: req.user?.id,
          targetUserId: req.params[userIdParam],
          permission,
          error: error.message,
        });

        if (error instanceof UnauthorizedError) {
          return res.status(401).json({ error: error.message });
        }
        if (error instanceof ForbiddenError) {
          return res.status(403).json({ error: error.message });
        }
        
        return res.status(500).json({ error: 'Internal server error' });
      }
    };
  }

  /**
   * Middleware to populate user permissions in request object
   */
  populateUserPermissions() {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (req.user) {
          const userPermissions = await this.roleService.getUserPermissions(req.user.id);
          req.user.roles = userPermissions.roles.map(role => role.name);
          req.user.permissions = userPermissions.allPermissions;
        }
        next();
      } catch (error) {
        logger.error('Failed to populate user permissions', {
          userId: req.user?.id,
          error: error.message,
        });
        // Don't fail the request, just continue without permissions
        next();
      }
    };
  }

  /**
   * Helper method to extract user ID from resource path
   */
  private extractUserIdFromResource(req: Request, resource: string): string | null {
    // Extract user ID from different resource patterns
    switch (resource) {
      case 'profile':
        return req.params.userId || req.user?.id || null;
      case 'interview':
        // For interviews, we might need to look up the owner
        return req.params.userId || null;
      case 'report':
        // For reports, we might need to look up the owner
        return req.params.userId || null;
      default:
        return req.params.userId || null;
    }
  }
}

// Convenience functions for common permission checks
export const createRBACMiddleware = (roleService: RoleService) => {
  return new RBACMiddleware(roleService);
};

// Common middleware factories
export const requireAdmin = (roleService: RoleService) => {
  const rbac = new RBACMiddleware(roleService);
  return rbac.requireRole({ roles: ['admin'] });
};

export const requireModerator = (roleService: RoleService) => {
  const rbac = new RBACMiddleware(roleService);
  return rbac.requireRole({ roles: ['admin', 'moderator'] });
};

export const requirePremium = (roleService: RoleService) => {
  const rbac = new RBACMiddleware(roleService);
  return rbac.requireRole({ roles: ['admin', 'premium_user'] });
};