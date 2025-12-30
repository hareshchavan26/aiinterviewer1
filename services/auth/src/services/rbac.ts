import {
  Role,
  Permission,
  UserRole,
  RoleRepository,
  RoleService,
  CreateRoleRequest,
  UpdateRoleRequest,
  AssignRoleRequest,
  RoleAssignmentResponse,
  UserPermissionsResponse,
  SystemRole,
  SystemPermission,
  NotFoundError,
  ConflictError,
  RoleNotFoundError,
  RoleAssignmentError,
  ValidationError,
} from '../types';
import { validateRequest } from '../utils/validation';
import { logger, logUserEvent } from '../utils/logger';
import { z } from 'zod';

// Validation schemas
const createRoleSchema = z.object({
  name: z.string().min(1, 'Role name is required').max(50, 'Role name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  permissions: z.array(z.string()).optional(),
});

const updateRoleSchema = z.object({
  name: z.string().min(1, 'Role name is required').max(50, 'Role name too long').optional(),
  description: z.string().max(500, 'Description too long').optional(),
  permissions: z.array(z.string()).optional(),
});

const assignRoleSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  roleId: z.string().min(1, 'Role ID is required'),
  expiresAt: z.date().optional(),
});

export class DefaultRoleService implements RoleService {
  constructor(private repository: RoleRepository) {}

  // Role management
  async createRole(roleData: CreateRoleRequest, createdBy: string): Promise<Role> {
    // Validate input
    const validatedData = validateRequest(createRoleSchema, roleData);

    try {
      // Validate permissions exist
      if (validatedData.permissions && validatedData.permissions.length > 0) {
        await this.validatePermissionsExist(validatedData.permissions);
      }

      const role = await this.repository.createRole({
        name: validatedData.name,
        description: validatedData.description,
        permissions: validatedData.permissions || [],
        isSystemRole: false,
      });

      logUserEvent('Role created', createdBy, { 
        roleId: role.id, 
        roleName: role.name,
        permissions: role.permissions 
      });

      return role;
    } catch (error) {
      logger.error('Failed to create role', { error, roleData, createdBy });
      throw error;
    }
  }

  async updateRole(roleId: string, roleData: UpdateRoleRequest, updatedBy: string): Promise<Role> {
    // Validate input
    const validatedData = validateRequest(updateRoleSchema, roleData);

    try {
      // Check if role exists
      const existingRole = await this.repository.findRoleById(roleId);
      if (!existingRole) {
        throw new RoleNotFoundError('Role not found', roleId);
      }

      // Prevent modification of system roles
      if (existingRole.isSystemRole) {
        throw new ConflictError('Cannot modify system role');
      }

      // Validate permissions exist
      if (validatedData.permissions && validatedData.permissions.length > 0) {
        await this.validatePermissionsExist(validatedData.permissions);
      }

      const updatedRole = await this.repository.updateRole(roleId, validatedData);

      logUserEvent('Role updated', updatedBy, { 
        roleId: updatedRole.id, 
        roleName: updatedRole.name,
        updatedFields: Object.keys(validatedData)
      });

      return updatedRole;
    } catch (error) {
      logger.error('Failed to update role', { error, roleId, roleData, updatedBy });
      throw error;
    }
  }

  async deleteRole(roleId: string, deletedBy: string): Promise<void> {
    try {
      // Check if role exists
      const existingRole = await this.repository.findRoleById(roleId);
      if (!existingRole) {
        throw new RoleNotFoundError('Role not found', roleId);
      }

      // Prevent deletion of system roles
      if (existingRole.isSystemRole) {
        throw new ConflictError('Cannot delete system role');
      }

      await this.repository.deleteRole(roleId);

      logUserEvent('Role deleted', deletedBy, { 
        roleId, 
        roleName: existingRole.name 
      });
    } catch (error) {
      logger.error('Failed to delete role', { error, roleId, deletedBy });
      throw error;
    }
  }

  async getRole(roleId: string): Promise<Role> {
    const role = await this.repository.findRoleById(roleId);
    if (!role) {
      throw new RoleNotFoundError('Role not found', roleId);
    }
    return role;
  }

  async getRoleByName(name: string): Promise<Role> {
    const role = await this.repository.findRoleByName(name);
    if (!role) {
      throw new RoleNotFoundError('Role not found', undefined, name);
    }
    return role;
  }

  async listRoles(): Promise<Role[]> {
    return await this.repository.listRoles();
  }

  // User role management
  async assignRole(assignmentData: AssignRoleRequest, assignedBy: string): Promise<RoleAssignmentResponse> {
    // Validate input
    const validatedData = validateRequest(assignRoleSchema, assignmentData);

    try {
      // Verify role exists
      const role = await this.repository.findRoleById(validatedData.roleId);
      if (!role) {
        throw new RoleNotFoundError('Role not found', validatedData.roleId);
      }

      const userRole = await this.repository.assignRole(
        validatedData.userId,
        validatedData.roleId,
        assignedBy,
        validatedData.expiresAt
      );

      logUserEvent('Role assigned', assignedBy, { 
        targetUserId: validatedData.userId,
        roleId: validatedData.roleId,
        roleName: role.name,
        expiresAt: validatedData.expiresAt
      });

      return {
        id: userRole.id,
        userId: userRole.userId,
        roleId: userRole.roleId,
        roleName: role.name,
        assignedBy: userRole.assignedBy,
        assignedAt: userRole.assignedAt,
        expiresAt: userRole.expiresAt,
      };
    } catch (error) {
      logger.error('Failed to assign role', { error, assignmentData, assignedBy });
      if (error instanceof ConflictError) {
        throw new RoleAssignmentError(error.message, validatedData.userId, validatedData.roleId);
      }
      throw error;
    }
  }

  async removeRole(userId: string, roleId: string, removedBy: string): Promise<void> {
    try {
      // Verify role exists
      const role = await this.repository.findRoleById(roleId);
      if (!role) {
        throw new RoleNotFoundError('Role not found', roleId);
      }

      await this.repository.removeRole(userId, roleId);

      logUserEvent('Role removed', removedBy, { 
        targetUserId: userId,
        roleId,
        roleName: role.name
      });
    } catch (error) {
      logger.error('Failed to remove role', { error, userId, roleId, removedBy });
      throw error;
    }
  }

  async getUserRoles(userId: string): Promise<RoleAssignmentResponse[]> {
    try {
      const userRoles = await this.repository.findUserRoles(userId);
      const roleAssignments: RoleAssignmentResponse[] = [];

      for (const userRole of userRoles) {
        const role = await this.repository.findRoleById(userRole.roleId);
        if (role) {
          roleAssignments.push({
            id: userRole.id,
            userId: userRole.userId,
            roleId: userRole.roleId,
            roleName: role.name,
            assignedBy: userRole.assignedBy,
            assignedAt: userRole.assignedAt,
            expiresAt: userRole.expiresAt,
          });
        }
      }

      return roleAssignments;
    } catch (error) {
      logger.error('Failed to get user roles', { error, userId });
      throw error;
    }
  }

  // Permission checking
  async getUserPermissions(userId: string): Promise<UserPermissionsResponse> {
    try {
      const userRoles = await this.repository.findUserRoles(userId);
      const roles = [];
      const allPermissions = new Set<string>();

      for (const userRole of userRoles) {
        const role = await this.repository.findRoleById(userRole.roleId);
        if (role) {
          roles.push({
            id: role.id,
            name: role.name,
            permissions: role.permissions,
          });
          role.permissions.forEach(permission => allPermissions.add(permission));
        }
      }

      return {
        userId,
        roles,
        allPermissions: Array.from(allPermissions),
      };
    } catch (error) {
      logger.error('Failed to get user permissions', { error, userId });
      throw error;
    }
  }

  async hasPermission(userId: string, permission: string): Promise<boolean> {
    return await this.repository.hasPermission(userId, permission);
  }

  async hasAnyPermission(userId: string, permissions: string[]): Promise<boolean> {
    return await this.repository.hasAnyPermission(userId, permissions);
  }

  async hasAllPermissions(userId: string, permissions: string[]): Promise<boolean> {
    return await this.repository.hasAllPermissions(userId, permissions);
  }

  // System initialization
  async initializeSystemRoles(): Promise<void> {
    try {
      logger.info('Initializing system roles and permissions');

      // Create system permissions
      await this.createSystemPermissions();

      // Create system roles
      await this.createSystemRoles();

      logger.info('System roles and permissions initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize system roles', { error });
      throw error;
    }
  }

  async ensureUserHasDefaultRole(userId: string): Promise<void> {
    try {
      const userRoles = await this.repository.findUserRoles(userId);
      
      // If user has no roles, assign default user role
      if (userRoles.length === 0) {
        const userRole = await this.repository.findRoleByName(SystemRole.USER);
        if (userRole) {
          await this.repository.assignRole(userId, userRole.id, 'system');
          logUserEvent('Default role assigned', 'system', { 
            targetUserId: userId,
            roleId: userRole.id,
            roleName: userRole.name
          });
        }
      }
    } catch (error) {
      logger.error('Failed to ensure user has default role', { error, userId });
      throw error;
    }
  }

  // Private helper methods
  private async validatePermissionsExist(permissions: string[]): Promise<void> {
    for (const permission of permissions) {
      const existingPermission = await this.repository.findPermissionByName(permission);
      if (!existingPermission) {
        throw new ValidationError(`Permission '${permission}' does not exist`);
      }
    }
  }

  private async createSystemPermissions(): Promise<void> {
    const permissions = Object.values(SystemPermission);
    
    for (const permission of permissions) {
      const existingPermission = await this.repository.findPermissionByName(permission);
      if (!existingPermission) {
        const [resource, action] = permission.split(':');
        await this.repository.createPermission({
          name: permission,
          description: `System permission: ${permission}`,
          resource,
          action,
        });
      }
    }
  }

  private async createSystemRoles(): Promise<void> {
    // Admin role - all permissions
    await this.createSystemRole(
      SystemRole.ADMIN,
      'System Administrator',
      Object.values(SystemPermission)
    );

    // Moderator role - moderation and some admin permissions
    await this.createSystemRole(
      SystemRole.MODERATOR,
      'Content Moderator',
      [
        SystemPermission.USER_READ,
        SystemPermission.USER_LIST,
        SystemPermission.PROFILE_READ,
        SystemPermission.INTERVIEW_READ,
        SystemPermission.INTERVIEW_LIST,
        SystemPermission.REPORT_READ,
        SystemPermission.MODERATE_CONTENT,
        SystemPermission.MODERATE_USERS,
        SystemPermission.MODERATE_REPORTS,
      ]
    );

    // Premium user role - premium features
    await this.createSystemRole(
      SystemRole.PREMIUM_USER,
      'Premium User',
      [
        SystemPermission.USER_READ,
        SystemPermission.PROFILE_READ,
        SystemPermission.PROFILE_UPDATE,
        SystemPermission.INTERVIEW_CREATE,
        SystemPermission.INTERVIEW_READ,
        SystemPermission.INTERVIEW_UPDATE,
        SystemPermission.INTERVIEW_DELETE,
        SystemPermission.REPORT_READ,
        SystemPermission.REPORT_EXPORT,
        SystemPermission.REPORT_SHARE,
        SystemPermission.PREMIUM_FEATURES,
        SystemPermission.PREMIUM_ANALYTICS,
        SystemPermission.PREMIUM_EXPORT,
      ]
    );

    // Regular user role - basic permissions
    await this.createSystemRole(
      SystemRole.USER,
      'Regular User',
      [
        SystemPermission.USER_READ,
        SystemPermission.PROFILE_READ,
        SystemPermission.PROFILE_UPDATE,
        SystemPermission.INTERVIEW_CREATE,
        SystemPermission.INTERVIEW_READ,
        SystemPermission.INTERVIEW_UPDATE,
        SystemPermission.INTERVIEW_DELETE,
        SystemPermission.REPORT_READ,
      ]
    );

    // Guest role - minimal permissions
    await this.createSystemRole(
      SystemRole.GUEST,
      'Guest User',
      [
        SystemPermission.USER_READ,
        SystemPermission.PROFILE_READ,
      ]
    );
  }

  private async createSystemRole(name: string, description: string, permissions: string[]): Promise<void> {
    const existingRole = await this.repository.findRoleByName(name);
    if (!existingRole) {
      await this.repository.createRole({
        name,
        description,
        permissions,
        isSystemRole: true,
      });
    } else {
      // Update permissions for existing system role
      await this.repository.updateRole(existingRole.id, { permissions });
    }
  }
}