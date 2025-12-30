import { Router, Request, Response } from 'express';
import {
  RoleService,
  CreateRoleRequest,
  UpdateRoleRequest,
  AssignRoleRequest,
  SystemPermission,
  AuthenticatedRequest,
  ValidationError,
  NotFoundError,
  ConflictError,
  RoleNotFoundError,
  RoleAssignmentError,
} from '../types';
import { RBACMiddleware } from '../middleware/rbac';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';

export const createRBACRoutes = (roleService: RoleService): Router => {
  const router = Router();
  const rbac = new RBACMiddleware(roleService);

  // Apply authentication to all routes
  router.use(authenticateToken);

  // Populate user permissions for all routes
  router.use(rbac.populateUserPermissions());

  // Role management routes
  
  /**
   * GET /roles
   * List all roles
   */
  router.get('/roles', 
    rbac.requirePermission({ permission: SystemPermission.ADMIN_ROLE_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const roles = await roleService.listRoles();
        res.json({ roles });
      } catch (error) {
        logger.error('Failed to list roles', { error, userId: req.user?.id });
        res.status(500).json({ error: 'Failed to list roles' });
      }
    }
  );

  /**
   * GET /roles/:roleId
   * Get role by ID
   */
  router.get('/roles/:roleId',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_ROLE_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { roleId } = req.params;
        const role = await roleService.getRole(roleId);
        res.json({ role });
      } catch (error) {
        logger.error('Failed to get role', { error, roleId: req.params.roleId, userId: req.user?.id });
        
        if (error instanceof RoleNotFoundError) {
          return res.status(404).json({ error: error.message });
        }
        
        res.status(500).json({ error: 'Failed to get role' });
      }
    }
  );

  /**
   * POST /roles
   * Create new role
   */
  router.post('/roles',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_ROLE_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const roleData: CreateRoleRequest = req.body;
        const createdBy = req.user!.id;
        
        const role = await roleService.createRole(roleData, createdBy);
        res.status(201).json({ role });
      } catch (error) {
        logger.error('Failed to create role', { error, roleData: req.body, userId: req.user?.id });
        
        if (error instanceof ValidationError) {
          return res.status(400).json({ error: error.message, field: error.field });
        }
        if (error instanceof ConflictError) {
          return res.status(409).json({ error: error.message });
        }
        
        res.status(500).json({ error: 'Failed to create role' });
      }
    }
  );

  /**
   * PUT /roles/:roleId
   * Update role
   */
  router.put('/roles/:roleId',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_ROLE_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { roleId } = req.params;
        const roleData: UpdateRoleRequest = req.body;
        const updatedBy = req.user!.id;
        
        const role = await roleService.updateRole(roleId, roleData, updatedBy);
        res.json({ role });
      } catch (error) {
        logger.error('Failed to update role', { 
          error, 
          roleId: req.params.roleId, 
          roleData: req.body, 
          userId: req.user?.id 
        });
        
        if (error instanceof ValidationError) {
          return res.status(400).json({ error: error.message, field: error.field });
        }
        if (error instanceof RoleNotFoundError) {
          return res.status(404).json({ error: error.message });
        }
        if (error instanceof ConflictError) {
          return res.status(409).json({ error: error.message });
        }
        
        res.status(500).json({ error: 'Failed to update role' });
      }
    }
  );

  /**
   * DELETE /roles/:roleId
   * Delete role
   */
  router.delete('/roles/:roleId',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_ROLE_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { roleId } = req.params;
        const deletedBy = req.user!.id;
        
        await roleService.deleteRole(roleId, deletedBy);
        res.status(204).send();
      } catch (error) {
        logger.error('Failed to delete role', { 
          error, 
          roleId: req.params.roleId, 
          userId: req.user?.id 
        });
        
        if (error instanceof RoleNotFoundError) {
          return res.status(404).json({ error: error.message });
        }
        if (error instanceof ConflictError) {
          return res.status(409).json({ error: error.message });
        }
        
        res.status(500).json({ error: 'Failed to delete role' });
      }
    }
  );

  // User role assignment routes

  /**
   * GET /users/:userId/roles
   * Get user's roles
   */
  router.get('/users/:userId/roles',
    rbac.requireSelfOrPermission(SystemPermission.ADMIN_USER_MANAGEMENT),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { userId } = req.params;
        const roles = await roleService.getUserRoles(userId);
        res.json({ roles });
      } catch (error) {
        logger.error('Failed to get user roles', { 
          error, 
          targetUserId: req.params.userId, 
          userId: req.user?.id 
        });
        res.status(500).json({ error: 'Failed to get user roles' });
      }
    }
  );

  /**
   * GET /users/:userId/permissions
   * Get user's permissions
   */
  router.get('/users/:userId/permissions',
    rbac.requireSelfOrPermission(SystemPermission.ADMIN_USER_MANAGEMENT),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { userId } = req.params;
        const permissions = await roleService.getUserPermissions(userId);
        res.json(permissions);
      } catch (error) {
        logger.error('Failed to get user permissions', { 
          error, 
          targetUserId: req.params.userId, 
          userId: req.user?.id 
        });
        res.status(500).json({ error: 'Failed to get user permissions' });
      }
    }
  );

  /**
   * POST /users/:userId/roles
   * Assign role to user
   */
  router.post('/users/:userId/roles',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_USER_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { userId } = req.params;
        const { roleId, expiresAt } = req.body;
        const assignedBy = req.user!.id;
        
        const assignmentData: AssignRoleRequest = {
          userId,
          roleId,
          expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        };
        
        const assignment = await roleService.assignRole(assignmentData, assignedBy);
        res.status(201).json({ assignment });
      } catch (error) {
        logger.error('Failed to assign role', { 
          error, 
          targetUserId: req.params.userId,
          assignmentData: req.body,
          userId: req.user?.id 
        });
        
        if (error instanceof ValidationError) {
          return res.status(400).json({ error: error.message, field: error.field });
        }
        if (error instanceof RoleNotFoundError) {
          return res.status(404).json({ error: error.message });
        }
        if (error instanceof RoleAssignmentError) {
          return res.status(409).json({ error: error.message });
        }
        
        res.status(500).json({ error: 'Failed to assign role' });
      }
    }
  );

  /**
   * DELETE /users/:userId/roles/:roleId
   * Remove role from user
   */
  router.delete('/users/:userId/roles/:roleId',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_USER_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { userId, roleId } = req.params;
        const removedBy = req.user!.id;
        
        await roleService.removeRole(userId, roleId, removedBy);
        res.status(204).send();
      } catch (error) {
        logger.error('Failed to remove role', { 
          error, 
          targetUserId: req.params.userId,
          roleId: req.params.roleId,
          userId: req.user?.id 
        });
        
        if (error instanceof RoleNotFoundError || error instanceof NotFoundError) {
          return res.status(404).json({ error: error.message });
        }
        
        res.status(500).json({ error: 'Failed to remove role' });
      }
    }
  );

  // Permission checking routes

  /**
   * POST /users/:userId/permissions/check
   * Check if user has specific permission(s)
   */
  router.post('/users/:userId/permissions/check',
    rbac.requireSelfOrPermission(SystemPermission.ADMIN_USER_MANAGEMENT),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { userId } = req.params;
        const { permission, permissions, requireAll = false } = req.body;
        
        let hasPermission = false;
        
        if (permission) {
          // Check single permission
          hasPermission = await roleService.hasPermission(userId, permission);
        } else if (permissions && Array.isArray(permissions)) {
          // Check multiple permissions
          if (requireAll) {
            hasPermission = await roleService.hasAllPermissions(userId, permissions);
          } else {
            hasPermission = await roleService.hasAnyPermission(userId, permissions);
          }
        } else {
          return res.status(400).json({ error: 'Either permission or permissions array is required' });
        }
        
        res.json({ hasPermission });
      } catch (error) {
        logger.error('Failed to check permissions', { 
          error, 
          targetUserId: req.params.userId,
          checkData: req.body,
          userId: req.user?.id 
        });
        res.status(500).json({ error: 'Failed to check permissions' });
      }
    }
  );

  // Admin utility routes

  /**
   * POST /admin/initialize-system-roles
   * Initialize system roles and permissions
   */
  router.post('/admin/initialize-system-roles',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_SYSTEM_SETTINGS }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        await roleService.initializeSystemRoles();
        res.json({ message: 'System roles initialized successfully' });
      } catch (error) {
        logger.error('Failed to initialize system roles', { error, userId: req.user?.id });
        res.status(500).json({ error: 'Failed to initialize system roles' });
      }
    }
  );

  /**
   * POST /admin/users/:userId/ensure-default-role
   * Ensure user has default role
   */
  router.post('/admin/users/:userId/ensure-default-role',
    rbac.requirePermission({ permission: SystemPermission.ADMIN_USER_MANAGEMENT }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { userId } = req.params;
        await roleService.ensureUserHasDefaultRole(userId);
        res.json({ message: 'Default role ensured for user' });
      } catch (error) {
        logger.error('Failed to ensure default role', { 
          error, 
          targetUserId: req.params.userId,
          userId: req.user?.id 
        });
        res.status(500).json({ error: 'Failed to ensure default role' });
      }
    }
  );

  return router;
};