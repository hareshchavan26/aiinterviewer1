import { Request, Response } from 'express';
import {
  SubscriptionService,
  PaymentService,
  CreateSubscriptionRequest,
  UpdateSubscriptionRequest,
  UsageTrackingRequest,
  SubscriptionError,
  UsageLimitExceededError,
  PlanNotFoundError,
  SubscriptionNotFoundError,
} from '../types';
import { logger } from '../utils/logger';

export class SubscriptionController {
  constructor(
    private subscriptionService: SubscriptionService,
    private paymentService: PaymentService
  ) {}

  async createSubscription(req: Request, res: Response): Promise<void> {
    try {
      const subscriptionData: CreateSubscriptionRequest = req.body;
      
      // Create customer in Stripe first if payment method is provided
      let stripeCustomerId: string | undefined;
      if (subscriptionData.paymentMethodId) {
        // In a real app, you'd get user email from the authenticated user
        const userEmail = req.body.email || 'user@example.com';
        stripeCustomerId = await this.paymentService.createCustomer(
          subscriptionData.userId,
          userEmail
        );

        // Attach payment method
        await this.paymentService.attachPaymentMethod(
          stripeCustomerId,
          subscriptionData.paymentMethodId
        );
      }

      const subscription = await this.subscriptionService.createSubscription(subscriptionData);

      // Create Stripe subscription if we have a customer and it's not a free plan
      if (stripeCustomerId && subscription.plan.price > 0) {
        const stripeSubscription = await this.paymentService.createSubscription(
          stripeCustomerId,
          subscription.plan.stripePriceId!,
          {
            trialPeriodDays: subscriptionData.trialDays,
            paymentMethodId: subscriptionData.paymentMethodId,
            metadata: {
              subscriptionId: subscription.subscription.id,
              userId: subscriptionData.userId,
            },
          }
        );

        // Update our subscription with Stripe data
        await this.subscriptionService.updateSubscription(subscription.subscription.id, {
          // This would need to be added to the update request type
        });
      }

      res.status(201).json(subscription);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async updateSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { subscriptionId } = req.params;
      const updateData: UpdateSubscriptionRequest = req.body;

      const subscription = await this.subscriptionService.updateSubscription(subscriptionId, updateData);

      // Update Stripe subscription if plan changed
      if (updateData.planId && subscription.subscription.stripeSubscriptionId) {
        await this.paymentService.updateSubscription(
          subscription.subscription.stripeSubscriptionId,
          {
            items: [{
              id: subscription.subscription.stripeSubscriptionId,
              price: subscription.plan.stripePriceId,
            }],
          }
        );
      }

      res.json(subscription);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async cancelSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { subscriptionId } = req.params;
      const { immediately = false } = req.body;

      const subscription = await this.subscriptionService.cancelSubscription(subscriptionId, immediately);

      // Cancel Stripe subscription
      if (subscription.stripeSubscriptionId) {
        await this.paymentService.cancelSubscription(subscription.stripeSubscriptionId, immediately);
      }

      res.json(subscription);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async getUserSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const subscription = await this.subscriptionService.getUserSubscription(userId);

      if (!subscription) {
        res.status(404).json({ error: 'Subscription not found' });
        return;
      }

      res.json(subscription);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async getSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { subscriptionId } = req.params;
      const subscription = await this.subscriptionService.getSubscription(subscriptionId);
      res.json(subscription);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async trackUsage(req: Request, res: Response): Promise<void> {
    try {
      const usageData: UsageTrackingRequest = req.body;
      
      // Validate required fields
      if (!usageData.subscriptionId || !usageData.usageType) {
        res.status(400).json({
          error: 'subscriptionId and usageType are required',
          code: 'VALIDATION_ERROR',
        });
        return;
      }

      // Validate quantity
      if (usageData.quantity !== undefined && usageData.quantity <= 0) {
        res.status(400).json({
          error: 'quantity must be greater than 0',
          code: 'VALIDATION_ERROR',
        });
        return;
      }

      await this.subscriptionService.trackUsage(usageData);
      res.status(204).send();
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async getCurrentUsage(req: Request, res: Response): Promise<void> {
    try {
      const { subscriptionId } = req.params;
      const usage = await this.subscriptionService.getCurrentUsage(subscriptionId);
      res.json(usage);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async checkUsageLimit(req: Request, res: Response): Promise<void> {
    try {
      const { subscriptionId } = req.params;
      const { usageType, quantity = 1 } = req.query;

      const usageCheck = await this.subscriptionService.checkUsageLimit(
        subscriptionId,
        usageType as any,
        Number(quantity)
      );

      res.json(usageCheck);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  async retryFailedPayment(req: Request, res: Response): Promise<void> {
    try {
      const { subscriptionId } = req.params;
      
      const subscription = await this.subscriptionService.getSubscription(subscriptionId);
      if (!subscription.subscription.stripeSubscriptionId) {
        res.status(400).json({ error: 'No Stripe subscription found' });
        return;
      }

      await this.paymentService.retryFailedPayment(subscription.subscription.stripeSubscriptionId);
      res.status(204).send();
    } catch (error) {
      this.handleError(error, res);
    }
  }

  private handleError(error: any, res: Response): void {
    logger.error('Controller error', { error });

    if (error instanceof UsageLimitExceededError) {
      res.status(403).json({
        error: error.message,
        code: error.code,
        usageType: error.usageType,
        currentUsage: error.currentUsage,
        limit: error.limit,
      });
    } else if (error instanceof PlanNotFoundError || error instanceof SubscriptionNotFoundError) {
      res.status(404).json({
        error: error.message,
        code: error.code,
      });
    } else if (error instanceof SubscriptionError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
    } else {
      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      });
    }
  }
}