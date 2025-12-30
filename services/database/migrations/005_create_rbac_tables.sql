-- Create RBAC (Role-Based Access Control) tables

-- Permissions table
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    resource VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    is_system_role BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Role permissions junction table
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    UNIQUE(role_id, permission_id)
);

-- User roles junction table
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_by UUID NOT NULL REFERENCES users(id),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(user_id, role_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_permissions_name ON permissions(name);
CREATE INDEX IF NOT EXISTS idx_permissions_resource_action ON permissions(resource, action);
CREATE INDEX IF NOT EXISTS idx_roles_name ON roles(name);
CREATE INDEX IF NOT EXISTS idx_roles_is_system ON roles(is_system_role);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_expires_at ON user_roles(expires_at);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for roles table
CREATE TRIGGER update_roles_updated_at 
    BEFORE UPDATE ON roles 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE permissions IS 'System permissions that can be assigned to roles';
COMMENT ON TABLE roles IS 'User roles that group permissions together';
COMMENT ON TABLE role_permissions IS 'Junction table linking roles to their permissions';
COMMENT ON TABLE user_roles IS 'Junction table linking users to their assigned roles';

COMMENT ON COLUMN permissions.name IS 'Unique permission identifier (e.g., user:create, interview:read)';
COMMENT ON COLUMN permissions.resource IS 'The resource this permission applies to (e.g., user, interview)';
COMMENT ON COLUMN permissions.action IS 'The action this permission allows (e.g., create, read, update, delete)';
COMMENT ON COLUMN roles.is_system_role IS 'Whether this is a system-defined role that cannot be deleted';
COMMENT ON COLUMN user_roles.expires_at IS 'When this role assignment expires (NULL for permanent)';
COMMENT ON COLUMN user_roles.assigned_by IS 'User who assigned this role';

-- Insert system permissions
INSERT INTO permissions (name, description, resource, action) VALUES
-- User management permissions
('user:create', 'Create new users', 'user', 'create'),
('user:read', 'Read user information', 'user', 'read'),
('user:update', 'Update user information', 'user', 'update'),
('user:delete', 'Delete users', 'user', 'delete'),
('user:list', 'List users', 'user', 'list'),

-- Profile management permissions
('profile:read', 'Read user profiles', 'profile', 'read'),
('profile:update', 'Update user profiles', 'profile', 'update'),
('profile:delete', 'Delete user profiles', 'profile', 'delete'),

-- Interview management permissions
('interview:create', 'Create interviews', 'interview', 'create'),
('interview:read', 'Read interviews', 'interview', 'read'),
('interview:update', 'Update interviews', 'interview', 'update'),
('interview:delete', 'Delete interviews', 'interview', 'delete'),
('interview:list', 'List interviews', 'interview', 'list'),

-- Report management permissions
('report:read', 'Read reports', 'report', 'read'),
('report:export', 'Export reports', 'report', 'export'),
('report:share', 'Share reports', 'report', 'share'),

-- Admin permissions
('admin:panel_access', 'Access admin panel', 'admin', 'panel_access'),
('admin:user_management', 'Manage users', 'admin', 'user_management'),
('admin:role_management', 'Manage roles and permissions', 'admin', 'role_management'),
('admin:system_settings', 'Manage system settings', 'admin', 'system_settings'),
('admin:analytics', 'Access system analytics', 'admin', 'analytics'),

-- Moderation permissions
('moderate:content', 'Moderate content', 'moderate', 'content'),
('moderate:users', 'Moderate users', 'moderate', 'users'),
('moderate:reports', 'Moderate reports', 'moderate', 'reports'),

-- Premium permissions
('premium:features', 'Access premium features', 'premium', 'features'),
('premium:analytics', 'Access premium analytics', 'premium', 'analytics'),
('premium:export', 'Export premium content', 'premium', 'export')

ON CONFLICT (name) DO NOTHING;

-- Insert system roles
INSERT INTO roles (name, description, is_system_role) VALUES
('admin', 'System Administrator', true),
('moderator', 'Content Moderator', true),
('premium_user', 'Premium User', true),
('user', 'Regular User', true),
('guest', 'Guest User', true)
ON CONFLICT (name) DO NOTHING;

-- Assign permissions to admin role (all permissions)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign permissions to moderator role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'moderator'
AND p.name IN (
    'user:read', 'user:list', 'profile:read',
    'interview:read', 'interview:list', 'report:read',
    'moderate:content', 'moderate:users', 'moderate:reports'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign permissions to premium_user role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'premium_user'
AND p.name IN (
    'user:read', 'profile:read', 'profile:update',
    'interview:create', 'interview:read', 'interview:update', 'interview:delete',
    'report:read', 'report:export', 'report:share',
    'premium:features', 'premium:analytics', 'premium:export'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign permissions to user role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'user'
AND p.name IN (
    'user:read', 'profile:read', 'profile:update',
    'interview:create', 'interview:read', 'interview:update', 'interview:delete',
    'report:read'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign permissions to guest role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'guest'
AND p.name IN ('user:read', 'profile:read')
ON CONFLICT (role_id, permission_id) DO NOTHING;