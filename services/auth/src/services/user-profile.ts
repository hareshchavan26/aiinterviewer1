import {
  UserProfile,
  UserPreferences,
  UserSettings,
  ProfilePicture,
  UpdateUserProfileRequest,
  UpdateUserPreferencesRequest,
  UpdateUserSettingsRequest,
  UserProfileRepository,
  FileStorageService,
  UserProfileService,
  NotFoundError,
  ValidationError,
} from '../types';
import { validateRequest } from '../utils/validation';
import { logger, logUserEvent } from '../utils/logger';
import { z } from 'zod';

// Validation schemas
const profileSchema = z.object({
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
  location: z.string().max(100, 'Location must be less than 100 characters').optional(),
  website: z.string().max(200, 'Website URL must be less than 200 characters').optional(),
  linkedinUrl: z.string().max(200, 'LinkedIn URL must be less than 200 characters').optional(),
  githubUrl: z.string().max(200, 'GitHub URL must be less than 200 characters').optional(),
  phoneNumber: z.string().max(20, 'Phone number must be less than 20 characters').optional(),
  timezone: z.string().max(50, 'Timezone must be less than 50 characters').optional(),
  language: z.string().max(10, 'Language code must be less than 10 characters').optional(),
});

const preferencesSchema = z.object({
  defaultIndustry: z.string().max(100, 'Industry must be less than 100 characters').optional(),
  defaultRole: z.string().max(100, 'Role must be less than 100 characters').optional(),
  preferredInterviewLength: z.number().min(15, 'Interview length must be at least 15 minutes').max(180, 'Interview length must be at most 180 minutes').optional(),
  difficultyLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  marketingEmails: z.boolean().optional(),
  progressUpdates: z.boolean().optional(),
  reminderNotifications: z.boolean().optional(),
  profileVisibility: z.enum(['public', 'private', 'connections']).optional(),
  dataSharing: z.boolean().optional(),
  analyticsOptOut: z.boolean().optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  language: z.string().max(10, 'Language code must be less than 10 characters').optional(),
});

const settingsSchema = z.object({
  twoFactorEnabled: z.boolean().optional(),
  sessionTimeout: z.number().min(5, 'Session timeout must be at least 5 minutes').max(1440, 'Session timeout must be at most 1440 minutes').optional(),
  autoRecording: z.boolean().optional(),
  cameraEnabled: z.boolean().optional(),
  microphoneEnabled: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  fontSize: z.enum(['small', 'medium', 'large']).optional(),
  screenReader: z.boolean().optional(),
});

export class DefaultUserProfileService implements UserProfileService {
  constructor(
    private repository: UserProfileRepository,
    private fileStorage: FileStorageService
  ) {}

  // Profile management
  async getProfile(userId: string): Promise<UserProfile> {
    const profile = await this.repository.findProfileByUserId(userId);
    
    if (!profile) {
      // Create default profile if it doesn't exist
      return await this.repository.createProfile(userId, {});
    }
    
    return profile;
  }

  async updateProfile(userId: string, profileData: UpdateUserProfileRequest): Promise<UserProfile> {
    // Validate input
    const validatedData = validateRequest(profileSchema, profileData);
    
    // Validate URLs if provided
    if (validatedData.website && !this.isValidUrl(validatedData.website)) {
      throw new ValidationError('Invalid website URL');
    }
    if (validatedData.linkedinUrl && !this.isValidUrl(validatedData.linkedinUrl)) {
      throw new ValidationError('Invalid LinkedIn URL');
    }
    if (validatedData.githubUrl && !this.isValidUrl(validatedData.githubUrl)) {
      throw new ValidationError('Invalid GitHub URL');
    }

    try {
      // Check if profile exists, create if not
      let profile = await this.repository.findProfileByUserId(userId);
      
      if (!profile) {
        profile = await this.repository.createProfile(userId, validatedData);
      } else {
        profile = await this.repository.updateProfile(userId, validatedData);
      }

      logUserEvent('Profile updated', userId, { updatedFields: Object.keys(validatedData) });
      return profile;
    } catch (error) {
      logger.error('Failed to update user profile', { userId, error });
      throw error;
    }
  }

  async deleteProfile(userId: string): Promise<void> {
    try {
      await this.repository.deleteProfile(userId);
      logUserEvent('Profile deleted', userId);
    } catch (error) {
      if (error instanceof NotFoundError) {
        // Profile doesn't exist, nothing to delete
        return;
      }
      logger.error('Failed to delete user profile', { userId, error });
      throw error;
    }
  }

  // Preferences management
  async getPreferences(userId: string): Promise<UserPreferences> {
    const preferences = await this.repository.findPreferencesByUserId(userId);
    
    if (!preferences) {
      // Create default preferences if they don't exist
      return await this.repository.createPreferences(userId, {
        emailNotifications: true,
        pushNotifications: true,
        marketingEmails: false,
        progressUpdates: true,
        reminderNotifications: true,
        profileVisibility: 'private',
        dataSharing: false,
        analyticsOptOut: false,
      });
    }
    
    return preferences;
  }

  async updatePreferences(userId: string, preferencesData: UpdateUserPreferencesRequest): Promise<UserPreferences> {
    // Validate input
    const validatedData = validateRequest(preferencesSchema, preferencesData);

    try {
      // Check if preferences exist, create if not
      let preferences = await this.repository.findPreferencesByUserId(userId);
      
      if (!preferences) {
        preferences = await this.repository.createPreferences(userId, {
          ...validatedData,
          emailNotifications: validatedData.emailNotifications ?? true,
          pushNotifications: validatedData.pushNotifications ?? true,
          marketingEmails: validatedData.marketingEmails ?? false,
          progressUpdates: validatedData.progressUpdates ?? true,
          reminderNotifications: validatedData.reminderNotifications ?? true,
          profileVisibility: validatedData.profileVisibility ?? 'private',
          dataSharing: validatedData.dataSharing ?? false,
          analyticsOptOut: validatedData.analyticsOptOut ?? false,
        });
      } else {
        preferences = await this.repository.updatePreferences(userId, validatedData);
      }

      logUserEvent('Preferences updated', userId, { updatedFields: Object.keys(validatedData) });
      return preferences;
    } catch (error) {
      logger.error('Failed to update user preferences', { userId, error });
      throw error;
    }
  }

  async resetPreferences(userId: string): Promise<UserPreferences> {
    const defaultPreferences = {
      emailNotifications: true,
      pushNotifications: true,
      marketingEmails: false,
      progressUpdates: true,
      reminderNotifications: true,
      profileVisibility: 'private' as const,
      dataSharing: false,
      analyticsOptOut: false,
    };

    try {
      let preferences = await this.repository.findPreferencesByUserId(userId);
      
      if (!preferences) {
        preferences = await this.repository.createPreferences(userId, defaultPreferences);
      } else {
        preferences = await this.repository.updatePreferences(userId, defaultPreferences);
      }

      logUserEvent('Preferences reset to defaults', userId);
      return preferences;
    } catch (error) {
      logger.error('Failed to reset user preferences', { userId, error });
      throw error;
    }
  }

  // Settings management
  async getSettings(userId: string): Promise<UserSettings> {
    const settings = await this.repository.findSettingsByUserId(userId);
    
    if (!settings) {
      // Create default settings if they don't exist
      return await this.repository.createSettings(userId, {
        twoFactorEnabled: false,
        autoRecording: false,
        cameraEnabled: true,
        microphoneEnabled: true,
        highContrast: false,
        fontSize: 'medium',
        screenReader: false,
      });
    }
    
    return settings;
  }

  async updateSettings(userId: string, settingsData: UpdateUserSettingsRequest): Promise<UserSettings> {
    // Validate input
    const validatedData = validateRequest(settingsSchema, settingsData);

    try {
      // Check if settings exist, create if not
      let settings = await this.repository.findSettingsByUserId(userId);
      
      if (!settings) {
        settings = await this.repository.createSettings(userId, {
          ...validatedData,
          twoFactorEnabled: validatedData.twoFactorEnabled ?? false,
          autoRecording: validatedData.autoRecording ?? false,
          cameraEnabled: validatedData.cameraEnabled ?? true,
          microphoneEnabled: validatedData.microphoneEnabled ?? true,
          highContrast: validatedData.highContrast ?? false,
          fontSize: validatedData.fontSize ?? 'medium',
          screenReader: validatedData.screenReader ?? false,
        });
      } else {
        settings = await this.repository.updateSettings(userId, validatedData);
      }

      logUserEvent('Settings updated', userId, { updatedFields: Object.keys(validatedData) });
      return settings;
    } catch (error) {
      logger.error('Failed to update user settings', { userId, error });
      throw error;
    }
  }

  async resetSettings(userId: string): Promise<UserSettings> {
    const defaultSettings = {
      twoFactorEnabled: false,
      autoRecording: false,
      cameraEnabled: true,
      microphoneEnabled: true,
      highContrast: false,
      fontSize: 'medium' as const,
      screenReader: false,
    };

    try {
      let settings = await this.repository.findSettingsByUserId(userId);
      
      if (!settings) {
        settings = await this.repository.createSettings(userId, defaultSettings);
      } else {
        settings = await this.repository.updateSettings(userId, defaultSettings);
      }

      logUserEvent('Settings reset to defaults', userId);
      return settings;
    } catch (error) {
      logger.error('Failed to reset user settings', { userId, error });
      throw error;
    }
  }

  // Profile picture management
  async uploadProfilePicture(userId: string, file: Buffer, filename: string, mimeType: string): Promise<ProfilePicture> {
    // Validate file type
    if (!mimeType.startsWith('image/')) {
      throw new ValidationError('File must be an image');
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.length > maxSize) {
      throw new ValidationError('File size must be less than 5MB');
    }

    try {
      // Delete existing profile picture if it exists
      const existingPicture = await this.repository.findProfilePictureByUserId(userId);
      if (existingPicture) {
        await this.fileStorage.deleteFile(existingPicture.filename);
        if (existingPicture.thumbnailUrl) {
          const thumbnailFilename = existingPicture.thumbnailUrl.split('/').pop();
          if (thumbnailFilename) {
            await this.fileStorage.deleteFile(thumbnailFilename);
          }
        }
      }

      // Upload main image
      const { url, filename: uploadedFilename } = await this.fileStorage.uploadFile(file, filename, mimeType);

      // Generate and upload thumbnail
      const thumbnailBuffer = await this.fileStorage.generateThumbnail(file, mimeType);
      const thumbnailFilename = `thumb_${uploadedFilename}`;
      const { url: thumbnailUrl } = await this.fileStorage.uploadFile(thumbnailBuffer, thumbnailFilename, 'image/jpeg');

      const pictureData = {
        filename: uploadedFilename,
        originalName: filename,
        mimeType,
        size: file.length,
        url,
        thumbnailUrl,
      };

      let profilePicture: ProfilePicture;
      if (existingPicture) {
        profilePicture = await this.repository.updateProfilePicture(userId, pictureData);
      } else {
        profilePicture = await this.repository.createProfilePicture(userId, pictureData);
      }

      logUserEvent('Profile picture uploaded', userId, { filename: uploadedFilename, size: file.length });
      return profilePicture;
    } catch (error) {
      logger.error('Failed to upload profile picture', { userId, error });
      throw error;
    }
  }

  async getProfilePicture(userId: string): Promise<ProfilePicture | null> {
    return await this.repository.findProfilePictureByUserId(userId);
  }

  async deleteProfilePicture(userId: string): Promise<void> {
    try {
      const existingPicture = await this.repository.findProfilePictureByUserId(userId);
      if (!existingPicture) {
        return; // Nothing to delete
      }

      // Delete files from storage
      await this.fileStorage.deleteFile(existingPicture.filename);
      if (existingPicture.thumbnailUrl) {
        const thumbnailFilename = existingPicture.thumbnailUrl.split('/').pop();
        if (thumbnailFilename) {
          await this.fileStorage.deleteFile(thumbnailFilename);
        }
      }

      // Delete from database
      await this.repository.deleteProfilePicture(userId);

      logUserEvent('Profile picture deleted', userId);
    } catch (error) {
      if (error instanceof NotFoundError) {
        // Picture doesn't exist, nothing to delete
        return;
      }
      logger.error('Failed to delete profile picture', { userId, error });
      throw error;
    }
  }

  // Complete user data
  async getCompleteUserData(userId: string): Promise<{
    profile: UserProfile;
    preferences: UserPreferences;
    settings: UserSettings;
    profilePicture?: ProfilePicture;
  }> {
    try {
      const [profile, preferences, settings, profilePicture] = await Promise.all([
        this.getProfile(userId),
        this.getPreferences(userId),
        this.getSettings(userId),
        this.getProfilePicture(userId),
      ]);

      return {
        profile,
        preferences,
        settings,
        profilePicture: profilePicture || undefined,
      };
    } catch (error) {
      logger.error('Failed to get complete user data', { userId, error });
      throw error;
    }
  }

  // Helper methods
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }
}