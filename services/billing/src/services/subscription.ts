import {
  SubscriptionPlan,
  UserSubscription,
  UsageMetrics,
  SubscriptionRepository,
  SubscriptionService,
  CreatePlanRequest,
  UpdatePlanRequest,
  CreateSubscriptionRequest,
  UpdateSubscriptionRequest,
  UsageTrackingRequest,
  SubscriptionResponse,
  UsageCheckResponse,
  SubscriptionTier,
  SubscriptionStatus,
  BillingInterval,
  UsageType,
  FeatureCategory,
  PlanFeature,
  UsageLimits,
  PlanNotFoundError,
  SubscriptionNotFoundError,
  UsageLimitExceededError,
  InvalidPlanTransitionError,
  ValidationError,
  ConflictError,
} from '../types';
import { validateRequest } from '../utils/validation';
import { logger } from '../utils/logger';
import { z } from 'zod';

// Validation schemas
const createPlanSchema = z.object({
  name: z.string().min(1, 'Plan name is required').max(100, 'Plan name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  tier: z.nativeEnum(SubscriptionTier),
  price: z.number().min(0, 'Price must be non-negative'),
  currency: z.string().length(3, 'Currency must be 3 characters').default('usd'),
  billingInterval: z.nativeEnum(BillingInterval),
  features: z.array(z.string()).optional(),
  limits: z.object({
    interviewsPerMonth: z.number().min(0),
    analysisReportsPerMonth: z.number().min(0),
    aiQuestionsPerInterview: z.number().min(0),
    recordingMinutesPerMonth: z.number().min(0),
    exportsPerMonth: z.number().min(0),
    maxInterviewDuration: z.number().min(0),
    advancedAnalytics: z.boolean(),
    prioritySupport: z.boolean(),
    customBranding: z.boolean(),
  }),
});

const updatePlanSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  price: z.number().min(0).optional(),
  features: z.array(z.string()).optional(),
  limits: z.object({
    interviewsPerMonth: z.number().min(0).optional(),
    analysisReportsPerMonth: z.number().min(0).optional(),
    aiQuestionsPerInterview: z.number().min(0).optional(),
    recordingMinutesPerMonth: z.number().min(0).optional(),
    exportsPerMonth: z.number().min(0).optional(),
    maxInterviewDuration: z.number().min(0).optional(),
    advancedAnalytics: z.boolean().optional(),
    prioritySupport: z.boolean().optional(),
    customBranding: z.boolean().optional(),
  }).optional(),
  isActive: z.boolean().optional(),
});

const createSubscriptionSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  planId: z.string().min(1, 'Plan ID is required'),
  paymentMethodId: z.string().optional(),
  trialDays: z.number().min(0).max(365).optional(),
});

const updateSubscriptionSchema = z.object({
  planId: z.string().min(1).optional(),
  cancelAtPeriodEnd: z.boolean().optional(),
});

const usageTrackingSchema = z.object({
  subscriptionId: z.string().min(1, 'Subscription ID is required'),
  usageType: z.nativeEnum(UsageType),
  quantity: z.number().min(1).default(1),
  metadata: z.record(z.any()).optional(),
});

export class DefaultSubscriptionService implements SubscriptionService {
  constructor(private repository: SubscriptionRepository) {}

  // Plan management
  async createPlan(planData: CreatePlanRequest): Promise<SubscriptionPlan> {
    // Validate input
    const validatedData = validateRequest(createPlanSchema, planData);

    try {
      const plan = await this.repository.createPlan({
        name: validatedData.name,
        description: validatedData.description,
        tier: validatedData.tier,
        price: validatedData.price,
        currency: validatedData.currency,
        billingInterval: validatedData.billingInterval,
        features: this.createPlanFeatures(validatedData.features || [], validatedData.tier),
        limits: validatedData.limits,
        isActive: true,
      });

      logger.info('Subscription plan created', { planId: plan.id, planName: plan.name, tier: plan.tier });
      return plan;
    } catch (error) {
      logger.error('Failed to create subscription plan', { error, planData });
      throw error;
    }
  }

  async updatePlan(planId: string, planData: UpdatePlanRequest): Promise<SubscriptionPlan> {
    // Validate input
    const validatedData = validateRequest(updatePlanSchema, planData);

    try {
      // Check if plan exists
      const existingPlan = await this.repository.findPlanById(planId);
      if (!existingPlan) {
        throw new PlanNotFoundError('Plan not found', planId);
      }

      const updateData: Partial<SubscriptionPlan> = {
        name: validatedData.name,
        description: validatedData.description,
        price: validatedData.price,
        isActive: validatedData.isActive,
      };

      if (validatedData.features) {
        updateData.features = this.createPlanFeatures(validatedData.features, existingPlan.tier);
      }

      if (validatedData.limits) {
        updateData.limits = {
          interviewsPerMonth: validatedData.limits.interviewsPerMonth ?? existingPlan.limits.interviewsPerMonth,
          analysisReportsPerMonth: validatedData.limits.analysisReportsPerMonth ?? existingPlan.limits.analysisReportsPerMonth,
          aiQuestionsPerInterview: validatedData.limits.aiQuestionsPerInterview ?? existingPlan.limits.aiQuestionsPerInterview,
          recordingMinutesPerMonth: validatedData.limits.recordingMinutesPerMonth ?? existingPlan.limits.recordingMinutesPerMonth,
          exportsPerMonth: validatedData.limits.exportsPerMonth ?? existingPlan.limits.exportsPerMonth,
          maxInterviewDuration: validatedData.limits.maxInterviewDuration ?? existingPlan.limits.maxInterviewDuration,
          advancedAnalytics: validatedData.limits.advancedAnalytics ?? existingPlan.limits.advancedAnalytics,
          prioritySupport: validatedData.limits.prioritySupport ?? existingPlan.limits.prioritySupport,
          customBranding: validatedData.limits.customBranding ?? existingPlan.limits.customBranding,
        };
      }

      const updatedPlan = await this.repository.updatePlan(planId, updateData);

      logger.info('Subscription plan updated', { planId, updatedFields: Object.keys(validatedData) });
      return updatedPlan;
    } catch (error) {
      logger.error('Failed to update subscription plan', { error, planId, planData });
      throw error;
    }
  }

  async deletePlan(planId: string): Promise<void> {
    try {
      // Check if plan exists
      const existingPlan = await this.repository.findPlanById(planId);
      if (!existingPlan) {
        throw new PlanNotFoundError('Plan not found', planId);
      }

      // TODO: Check if plan has active subscriptions before deleting
      await this.repository.deletePlan(planId);

      logger.info('Subscription plan deleted', { planId });
    } catch (error) {
      logger.error('Failed to delete subscription plan', { error, planId });
      throw error;
    }
  }

  async getPlan(planId: string): Promise<SubscriptionPlan> {
    const plan = await this.repository.findPlanById(planId);
    if (!plan) {
      throw new PlanNotFoundError('Plan not found', planId);
    }
    return plan;
  }

  async listPlans(activeOnly: boolean = true): Promise<SubscriptionPlan[]> {
    return await this.repository.listPlans(activeOnly);
  }

  // Subscription management
  async createSubscription(subscriptionData: CreateSubscriptionRequest): Promise<SubscriptionResponse> {
    // Validate input
    const validatedData = validateRequest(createSubscriptionSchema, subscriptionData);

    try {
      // Verify plan exists
      const plan = await this.repository.findPlanById(validatedData.planId);
      if (!plan) {
        throw new PlanNotFoundError('Plan not found', validatedData.planId);
      }

      // Calculate period dates
      const now = new Date();
      const periodEnd = this.calculatePeriodEnd(now, plan.billingInterval);

      // Handle trial period
      let trialStart: Date | undefined;
      let trialEnd: Date | undefined;
      if (validatedData.trialDays && validatedData.trialDays > 0) {
        trialStart = now;
        trialEnd = new Date(now.getTime() + validatedData.trialDays * 24 * 60 * 60 * 1000);
      }

      const subscription = await this.repository.createSubscription({
        userId: validatedData.userId,
        planId: validatedData.planId,
        status: trialStart ? SubscriptionStatus.TRIALING : SubscriptionStatus.ACTIVE,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
        trialStart,
        trialEnd,
      });

      const usage = await this.repository.getCurrentUsage(subscription.id);

      logger.info('Subscription created', { 
        subscriptionId: subscription.id, 
        userId: validatedData.userId, 
        planId: validatedData.planId,
        hasTrial: !!trialStart
      });

      return this.buildSubscriptionResponse(subscription, plan, usage);
    } catch (error) {
      logger.error('Failed to create subscription', { error, subscriptionData });
      throw error;
    }
  }

  async updateSubscription(subscriptionId: string, subscriptionData: UpdateSubscriptionRequest): Promise<SubscriptionResponse> {
    // Validate input
    const validatedData = validateRequest(updateSubscriptionSchema, subscriptionData);

    try {
      // Check if subscription exists
      const existingSubscription = await this.repository.findSubscriptionById(subscriptionId);
      if (!existingSubscription) {
        throw new SubscriptionNotFoundError('Subscription not found', subscriptionId);
      }

      let updatedSubscription = existingSubscription;

      // Handle plan change
      if (validatedData.planId && validatedData.planId !== existingSubscription.planId) {
        const newPlan = await this.repository.findPlanById(validatedData.planId);
        if (!newPlan) {
          throw new PlanNotFoundError('New plan not found', validatedData.planId);
        }

        const currentPlan = await this.repository.findPlanById(existingSubscription.planId);
        if (currentPlan) {
          this.validatePlanTransition(currentPlan, newPlan);
        }

        updatedSubscription = await this.repository.updateSubscription(subscriptionId, {
          planId: validatedData.planId,
        });
      }

      // Handle cancellation
      if (validatedData.cancelAtPeriodEnd !== undefined) {
        updatedSubscription = await this.repository.updateSubscription(subscriptionId, {
          cancelAtPeriodEnd: validatedData.cancelAtPeriodEnd,
          canceledAt: validatedData.cancelAtPeriodEnd ? new Date() : undefined,
        });
      }

      const plan = await this.repository.findPlanById(updatedSubscription.planId);
      const usage = await this.repository.getCurrentUsage(subscriptionId);

      logger.info('Subscription updated', { subscriptionId, updatedFields: Object.keys(validatedData) });

      return this.buildSubscriptionResponse(updatedSubscription, plan!, usage);
    } catch (error) {
      logger.error('Failed to update subscription', { error, subscriptionId, subscriptionData });
      throw error;
    }
  }

  async cancelSubscription(subscriptionId: string, immediately: boolean = false): Promise<UserSubscription> {
    try {
      const subscription = await this.repository.findSubscriptionById(subscriptionId);
      if (!subscription) {
        throw new SubscriptionNotFoundError('Subscription not found', subscriptionId);
      }

      const updateData: Partial<UserSubscription> = {
        cancelAtPeriodEnd: !immediately,
        canceledAt: new Date(),
      };

      if (immediately) {
        updateData.status = SubscriptionStatus.CANCELED;
        updateData.currentPeriodEnd = new Date();
      }

      const updatedSubscription = await this.repository.updateSubscription(subscriptionId, updateData);

      logger.info('Subscription canceled', { subscriptionId, immediately });
      return updatedSubscription;
    } catch (error) {
      logger.error('Failed to cancel subscription', { error, subscriptionId, immediately });
      throw error;
    }
  }

  async getUserSubscription(userId: string): Promise<SubscriptionResponse | null> {
    try {
      const subscription = await this.repository.findSubscriptionByUserId(userId);
      if (!subscription) {
        return null;
      }

      const plan = await this.repository.findPlanById(subscription.planId);
      const usage = await this.repository.getCurrentUsage(subscription.id);

      return this.buildSubscriptionResponse(subscription, plan!, usage);
    } catch (error) {
      logger.error('Failed to get user subscription', { error, userId });
      throw error;
    }
  }

  async getSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
    try {
      const subscription = await this.repository.findSubscriptionById(subscriptionId);
      if (!subscription) {
        throw new SubscriptionNotFoundError('Subscription not found', subscriptionId);
      }

      const plan = await this.repository.findPlanById(subscription.planId);
      const usage = await this.repository.getCurrentUsage(subscription.id);

      return this.buildSubscriptionResponse(subscription, plan!, usage);
    } catch (error) {
      logger.error('Failed to get subscription', { error, subscriptionId });
      throw error;
    }
  }

  // Usage management
  async trackUsage(request: UsageTrackingRequest): Promise<void> {
    // Validate input
    const validatedData = validateRequest(usageTrackingSchema, request);

    try {
      // Check usage limits before tracking
      const usageCheck = await this.checkUsageLimit(
        validatedData.subscriptionId,
        validatedData.usageType,
        validatedData.quantity
      );

      if (!usageCheck.allowed) {
        throw new UsageLimitExceededError(
          usageCheck.reason || 'Usage limit exceeded',
          validatedData.usageType,
          usageCheck.currentUsage,
          usageCheck.limit
        );
      }

      await this.repository.trackUsage(
        validatedData.subscriptionId,
        validatedData.usageType,
        validatedData.quantity || 1
      );

      logger.info('Usage tracked', {
        subscriptionId: validatedData.subscriptionId,
        usageType: validatedData.usageType,
        quantity: validatedData.quantity,
      });
    } catch (error) {
      logger.error('Failed to track usage', { error, request });
      throw error;
    }
  }

  async checkUsageLimit(subscriptionId: string, usageType: UsageType, requestedQuantity: number = 1): Promise<UsageCheckResponse> {
    try {
      const subscription = await this.repository.findSubscriptionById(subscriptionId);
      if (!subscription) {
        throw new SubscriptionNotFoundError('Subscription not found', subscriptionId);
      }

      const plan = await this.repository.findPlanById(subscription.planId);
      if (!plan) {
        throw new PlanNotFoundError('Plan not found', subscription.planId);
      }

      const usage = await this.repository.getCurrentUsage(subscriptionId);

      // Check specific usage type limits
      let currentUsage: number;
      let limit: number;

      switch (usageType) {
        case UsageType.INTERVIEW_STARTED:
        case UsageType.INTERVIEW_COMPLETED:
          currentUsage = usage.interviewsUsed;
          limit = plan.limits.interviewsPerMonth;
          break;
        case UsageType.ANALYSIS_GENERATED:
          currentUsage = usage.analysisReportsGenerated;
          limit = plan.limits.analysisReportsPerMonth;
          break;
        case UsageType.AI_QUESTION_GENERATED:
          currentUsage = usage.aiQuestionsUsed;
          limit = plan.limits.aiQuestionsPerInterview;
          break;
        case UsageType.RECORDING_MINUTE_USED:
          currentUsage = usage.recordingMinutesUsed;
          limit = plan.limits.recordingMinutesPerMonth;
          break;
        case UsageType.REPORT_EXPORTED:
          currentUsage = usage.exportCount;
          limit = plan.limits.exportsPerMonth;
          break;
        default:
          return { allowed: true, currentUsage: 0, limit: 0 };
      }

      const allowed = (currentUsage + requestedQuantity) <= limit;

      if (!allowed) {
        // Suggest upgrade plan
        const suggestedPlan = await this.findUpgradePlan(plan.tier);
        return {
          allowed: false,
          reason: `Usage limit exceeded. Current: ${currentUsage}, Limit: ${limit}, Requested: ${requestedQuantity}`,
          currentUsage,
          limit,
          upgradeRequired: true,
          suggestedPlan,
        };
      }

      return {
        allowed: true,
        currentUsage,
        limit,
      };
    } catch (error) {
      logger.error('Failed to check usage limit', { error, subscriptionId, usageType, requestedQuantity });
      throw error;
    }
  }

  async getCurrentUsage(subscriptionId: string): Promise<UsageMetrics> {
    return await this.repository.getCurrentUsage(subscriptionId);
  }

  async resetUsageForPeriod(subscriptionId: string): Promise<UsageMetrics> {
    try {
      const subscription = await this.repository.findSubscriptionById(subscriptionId);
      if (!subscription) {
        throw new SubscriptionNotFoundError('Subscription not found', subscriptionId);
      }

      const plan = await this.repository.findPlanById(subscription.planId);
      if (!plan) {
        throw new PlanNotFoundError('Plan not found', subscription.planId);
      }

      const now = new Date();
      const periodEnd = this.calculatePeriodEnd(now, plan.billingInterval);

      const usage = await this.repository.resetUsage(subscriptionId, now, periodEnd);

      logger.info('Usage reset for new period', { subscriptionId });
      return usage;
    } catch (error) {
      logger.error('Failed to reset usage', { error, subscriptionId });
      throw error;
    }
  }

  // Feature access
  async hasFeatureAccess(userId: string, feature: string): Promise<boolean> {
    try {
      const subscription = await this.repository.findSubscriptionByUserId(userId);
      if (!subscription || subscription.status !== SubscriptionStatus.ACTIVE) {
        return false;
      }

      const plan = await this.repository.findPlanById(subscription.planId);
      if (!plan) {
        return false;
      }

      return plan.features.some(f => f.name === feature && f.isEnabled);
    } catch (error) {
      logger.error('Failed to check feature access', { error, userId, feature });
      return false;
    }
  }

  async getFeatureAccess(userId: string): Promise<PlanFeature[]> {
    try {
      const subscription = await this.repository.findSubscriptionByUserId(userId);
      if (!subscription || subscription.status !== SubscriptionStatus.ACTIVE) {
        return [];
      }

      const plan = await this.repository.findPlanById(subscription.planId);
      if (!plan) {
        return [];
      }

      return plan.features.filter(f => f.isEnabled);
    } catch (error) {
      logger.error('Failed to get feature access', { error, userId });
      return [];
    }
  }

  // System operations
  async initializeDefaultPlans(): Promise<void> {
    try {
      logger.info('Initializing default subscription plans');

      // Free plan
      await this.createDefaultPlan(SubscriptionTier.FREE, {
        name: 'Free',
        description: 'Basic interview practice with limited features',
        price: 0,
        limits: {
          interviewsPerMonth: 3,
          analysisReportsPerMonth: 3,
          aiQuestionsPerInterview: 5,
          recordingMinutesPerMonth: 60,
          exportsPerMonth: 1,
          maxInterviewDuration: 30,
          advancedAnalytics: false,
          prioritySupport: false,
          customBranding: false,
        },
      });

      // Basic plan
      await this.createDefaultPlan(SubscriptionTier.BASIC, {
        name: 'Basic',
        description: 'Enhanced interview practice with more features',
        price: 1999, // $19.99
        limits: {
          interviewsPerMonth: 15,
          analysisReportsPerMonth: 15,
          aiQuestionsPerInterview: 15,
          recordingMinutesPerMonth: 300,
          exportsPerMonth: 10,
          maxInterviewDuration: 60,
          advancedAnalytics: true,
          prioritySupport: false,
          customBranding: false,
        },
      });

      // Premium plan
      await this.createDefaultPlan(SubscriptionTier.PREMIUM, {
        name: 'Premium',
        description: 'Professional interview preparation with all features',
        price: 4999, // $49.99
        limits: {
          interviewsPerMonth: 100,
          analysisReportsPerMonth: 100,
          aiQuestionsPerInterview: 50,
          recordingMinutesPerMonth: 1000,
          exportsPerMonth: 50,
          maxInterviewDuration: 120,
          advancedAnalytics: true,
          prioritySupport: true,
          customBranding: true,
        },
      });

      logger.info('Default subscription plans initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize default plans', { error });
      throw error;
    }
  }

  async processSubscriptionRenewal(subscriptionId: string): Promise<void> {
    try {
      const subscription = await this.repository.findSubscriptionById(subscriptionId);
      if (!subscription) {
        throw new SubscriptionNotFoundError('Subscription not found', subscriptionId);
      }

      const plan = await this.repository.findPlanById(subscription.planId);
      if (!plan) {
        throw new PlanNotFoundError('Plan not found', subscription.planId);
      }

      // Calculate new period
      const newPeriodStart = subscription.currentPeriodEnd;
      const newPeriodEnd = this.calculatePeriodEnd(newPeriodStart, plan.billingInterval);

      // Update subscription
      await this.repository.updateSubscription(subscriptionId, {
        currentPeriodStart: newPeriodStart,
        currentPeriodEnd: newPeriodEnd,
        status: SubscriptionStatus.ACTIVE,
      });

      // Reset usage for new period
      await this.resetUsageForPeriod(subscriptionId);

      logger.info('Subscription renewed', { subscriptionId });
    } catch (error) {
      logger.error('Failed to process subscription renewal', { error, subscriptionId });
      throw error;
    }
  }

  async handleFailedPayment(subscriptionId: string): Promise<void> {
    try {
      await this.repository.updateSubscription(subscriptionId, {
        status: SubscriptionStatus.PAST_DUE,
      });

      logger.warn('Subscription marked as past due due to failed payment', { subscriptionId });
    } catch (error) {
      logger.error('Failed to handle failed payment', { error, subscriptionId });
      throw error;
    }
  }

  // Private helper methods
  private createPlanFeatures(featureNames: string[], tier: SubscriptionTier): PlanFeature[] {
    const allFeatures = this.getAllAvailableFeatures();
    const tierFeatures = this.getTierFeatures(tier);
    
    return allFeatures
      .filter(feature => tierFeatures.includes(feature.name) || featureNames.includes(feature.name))
      .map(feature => ({ ...feature, isEnabled: true }));
  }

  private getAllAvailableFeatures(): PlanFeature[] {
    return [
      { id: '1', name: 'basic_interviews', description: 'Basic interview sessions', category: FeatureCategory.INTERVIEWS, isEnabled: true },
      { id: '2', name: 'ai_questions', description: 'AI-generated questions', category: FeatureCategory.INTERVIEWS, isEnabled: true },
      { id: '3', name: 'basic_analysis', description: 'Basic performance analysis', category: FeatureCategory.ANALYSIS, isEnabled: true },
      { id: '4', name: 'advanced_analysis', description: 'Advanced multi-modal analysis', category: FeatureCategory.ANALYSIS, isEnabled: true },
      { id: '5', name: 'detailed_reports', description: 'Detailed performance reports', category: FeatureCategory.REPORTING, isEnabled: true },
      { id: '6', name: 'export_reports', description: 'Export reports to PDF/CSV', category: FeatureCategory.REPORTING, isEnabled: true },
      { id: '7', name: 'priority_support', description: 'Priority customer support', category: FeatureCategory.SUPPORT, isEnabled: true },
      { id: '8', name: 'custom_branding', description: 'Custom branding options', category: FeatureCategory.CUSTOMIZATION, isEnabled: true },
    ];
  }

  private getTierFeatures(tier: SubscriptionTier): string[] {
    switch (tier) {
      case SubscriptionTier.FREE:
        return ['basic_interviews', 'basic_analysis'];
      case SubscriptionTier.BASIC:
        return ['basic_interviews', 'ai_questions', 'basic_analysis', 'detailed_reports', 'export_reports'];
      case SubscriptionTier.PREMIUM:
        return ['basic_interviews', 'ai_questions', 'basic_analysis', 'advanced_analysis', 'detailed_reports', 'export_reports', 'priority_support', 'custom_branding'];
      case SubscriptionTier.ENTERPRISE:
        return ['basic_interviews', 'ai_questions', 'basic_analysis', 'advanced_analysis', 'detailed_reports', 'export_reports', 'priority_support', 'custom_branding'];
      default:
        return [];
    }
  }

  private async createDefaultPlan(tier: SubscriptionTier, planData: Partial<CreatePlanRequest>): Promise<void> {
    try {
      const existingPlan = await this.repository.findPlanByTier(tier);
      if (!existingPlan) {
        await this.createPlan({
          ...planData,
          tier,
          currency: 'usd',
          billingInterval: BillingInterval.MONTHLY,
        } as CreatePlanRequest);
      }
    } catch (error) {
      // Plan might already exist, ignore conflict errors
      if (!(error instanceof ConflictError)) {
        throw error;
      }
    }
  }

  private calculatePeriodEnd(start: Date, interval: BillingInterval): Date {
    const end = new Date(start);
    if (interval === BillingInterval.MONTHLY) {
      end.setMonth(end.getMonth() + 1);
    } else {
      end.setFullYear(end.getFullYear() + 1);
    }
    return end;
  }

  private validatePlanTransition(currentPlan: SubscriptionPlan, newPlan: SubscriptionPlan): void {
    // Define tier hierarchy
    const tierHierarchy = {
      [SubscriptionTier.FREE]: 0,
      [SubscriptionTier.BASIC]: 1,
      [SubscriptionTier.PREMIUM]: 2,
      [SubscriptionTier.ENTERPRISE]: 3,
    };

    const currentTierLevel = tierHierarchy[currentPlan.tier];
    const newTierLevel = tierHierarchy[newPlan.tier];

    // Allow upgrades and same-tier changes, but restrict downgrades
    if (newTierLevel < currentTierLevel) {
      throw new InvalidPlanTransitionError(
        'Downgrading plans is not allowed during the billing period',
        currentPlan.id,
        newPlan.id
      );
    }
  }

  private async findUpgradePlan(currentTier: SubscriptionTier): Promise<SubscriptionPlan | undefined> {
    const upgradeTier = this.getNextTier(currentTier);
    if (upgradeTier) {
      const plan = await this.repository.findPlanByTier(upgradeTier);
      return plan || undefined;
    }
    return undefined;
  }

  private getNextTier(currentTier: SubscriptionTier): SubscriptionTier | null {
    switch (currentTier) {
      case SubscriptionTier.FREE:
        return SubscriptionTier.BASIC;
      case SubscriptionTier.BASIC:
        return SubscriptionTier.PREMIUM;
      case SubscriptionTier.PREMIUM:
        return SubscriptionTier.ENTERPRISE;
      default:
        return null;
    }
  }

  private buildSubscriptionResponse(subscription: UserSubscription, plan: SubscriptionPlan, usage: UsageMetrics): SubscriptionResponse {
    return {
      subscription,
      plan,
      usage,
      remainingUsage: {
        interviews: Math.max(0, plan.limits.interviewsPerMonth - usage.interviewsUsed),
        analysisReports: Math.max(0, plan.limits.analysisReportsPerMonth - usage.analysisReportsGenerated),
        aiQuestions: Math.max(0, plan.limits.aiQuestionsPerInterview - usage.aiQuestionsUsed),
        recordingMinutes: Math.max(0, plan.limits.recordingMinutesPerMonth - usage.recordingMinutesUsed),
        exports: Math.max(0, plan.limits.exportsPerMonth - usage.exportCount),
      },
    };
  }
}