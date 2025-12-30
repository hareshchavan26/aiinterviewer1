-- Create billing and subscription tables

-- Subscription plans table
CREATE TABLE IF NOT EXISTS subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    tier VARCHAR(20) NOT NULL CHECK (tier IN ('free', 'basic', 'premium', 'enterprise')),
    price INTEGER NOT NULL DEFAULT 0, -- Price in cents
    currency VARCHAR(3) NOT NULL DEFAULT 'usd',
    billing_interval VARCHAR(20) NOT NULL CHECK (billing_interval IN ('monthly', 'yearly')),
    features JSONB NOT NULL DEFAULT '[]',
    limits JSONB NOT NULL DEFAULT '{}',
    stripe_product_id VARCHAR(100),
    stripe_price_id VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User subscriptions table
CREATE TABLE IF NOT EXISTS user_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id),
    stripe_subscription_id VARCHAR(100) UNIQUE,
    stripe_customer_id VARCHAR(100),
    status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN (
        'active', 'past_due', 'unpaid', 'canceled', 'incomplete', 
        'incomplete_expired', 'trialing', 'paused'
    )),
    current_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    current_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    canceled_at TIMESTAMP WITH TIME ZONE,
    trial_start TIMESTAMP WITH TIME ZONE,
    trial_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Usage metrics table
CREATE TABLE IF NOT EXISTS usage_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID NOT NULL REFERENCES user_subscriptions(id) ON DELETE CASCADE,
    period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    interviews_used INTEGER DEFAULT 0,
    analysis_reports_generated INTEGER DEFAULT 0,
    ai_questions_used INTEGER DEFAULT 0,
    recording_minutes_used INTEGER DEFAULT 0,
    export_count INTEGER DEFAULT 0,
    last_reset_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Usage events table (for detailed tracking)
CREATE TABLE IF NOT EXISTS usage_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID NOT NULL REFERENCES user_subscriptions(id) ON DELETE CASCADE,
    usage_type VARCHAR(50) NOT NULL CHECK (usage_type IN (
        'interview_started', 'interview_completed', 'analysis_generated',
        'report_exported', 'ai_question_generated', 'recording_minute_used'
    )),
    quantity INTEGER DEFAULT 1,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payment events table (for Stripe webhook events)
CREATE TABLE IF NOT EXISTS payment_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stripe_event_id VARCHAR(100) NOT NULL UNIQUE,
    event_type VARCHAR(100) NOT NULL,
    subscription_id UUID REFERENCES user_subscriptions(id),
    customer_id VARCHAR(100),
    payment_intent_id VARCHAR(100),
    invoice_id VARCHAR(100),
    amount INTEGER,
    currency VARCHAR(3),
    status VARCHAR(50),
    metadata JSONB,
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_subscription_plans_tier ON subscription_plans(tier);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_active ON subscription_plans(is_active);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_stripe_product ON subscription_plans(stripe_product_id);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_stripe_price ON subscription_plans(stripe_price_id);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_plan_id ON user_subscriptions(plan_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status ON user_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_subscription ON user_subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_customer ON user_subscriptions(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_period_end ON user_subscriptions(current_period_end);

CREATE INDEX IF NOT EXISTS idx_usage_metrics_subscription_id ON usage_metrics(subscription_id);
CREATE INDEX IF NOT EXISTS idx_usage_metrics_period ON usage_metrics(period_start, period_end);

CREATE INDEX IF NOT EXISTS idx_usage_events_subscription_id ON usage_events(subscription_id);
CREATE INDEX IF NOT EXISTS idx_usage_events_type ON usage_events(usage_type);
CREATE INDEX IF NOT EXISTS idx_usage_events_created_at ON usage_events(created_at);

CREATE INDEX IF NOT EXISTS idx_payment_events_stripe_event ON payment_events(stripe_event_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_subscription ON payment_events(subscription_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_type ON payment_events(event_type);
CREATE INDEX IF NOT EXISTS idx_payment_events_created_at ON payment_events(created_at);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_subscription_plans_updated_at 
    BEFORE UPDATE ON subscription_plans 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_subscriptions_updated_at 
    BEFORE UPDATE ON user_subscriptions 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_usage_metrics_updated_at 
    BEFORE UPDATE ON usage_metrics 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE subscription_plans IS 'Available subscription plans with pricing and features';
COMMENT ON TABLE user_subscriptions IS 'User subscription records linked to plans';
COMMENT ON TABLE usage_metrics IS 'Usage tracking for subscription billing periods';
COMMENT ON TABLE usage_events IS 'Detailed usage event log for auditing';
COMMENT ON TABLE payment_events IS 'Stripe webhook events for payment processing';

COMMENT ON COLUMN subscription_plans.price IS 'Price in cents (e.g., 1999 = $19.99)';
COMMENT ON COLUMN subscription_plans.features IS 'JSON array of plan features';
COMMENT ON COLUMN subscription_plans.limits IS 'JSON object with usage limits';
COMMENT ON COLUMN user_subscriptions.cancel_at_period_end IS 'Whether to cancel at the end of current period';
COMMENT ON COLUMN usage_metrics.period_start IS 'Start of the billing period for this usage';
COMMENT ON COLUMN usage_metrics.period_end IS 'End of the billing period for this usage';
COMMENT ON COLUMN usage_events.quantity IS 'Amount of usage (e.g., minutes, count)';
COMMENT ON COLUMN payment_events.amount IS 'Payment amount in cents';

-- Insert default subscription plans
INSERT INTO subscription_plans (name, description, tier, price, currency, billing_interval, features, limits) VALUES
(
    'Free',
    'Basic interview practice with limited features',
    'free',
    0,
    'usd',
    'monthly',
    '[
        {"id": "1", "name": "basic_interviews", "description": "Basic interview sessions", "category": "interviews", "isEnabled": true},
        {"id": "3", "name": "basic_analysis", "description": "Basic performance analysis", "category": "analysis", "isEnabled": true}
    ]',
    '{
        "interviewsPerMonth": 3,
        "analysisReportsPerMonth": 3,
        "aiQuestionsPerInterview": 5,
        "recordingMinutesPerMonth": 60,
        "exportsPerMonth": 1,
        "maxInterviewDuration": 30,
        "advancedAnalytics": false,
        "prioritySupport": false,
        "customBranding": false
    }'
),
(
    'Basic',
    'Enhanced interview practice with more features',
    'basic',
    1999,
    'usd',
    'monthly',
    '[
        {"id": "1", "name": "basic_interviews", "description": "Basic interview sessions", "category": "interviews", "isEnabled": true},
        {"id": "2", "name": "ai_questions", "description": "AI-generated questions", "category": "interviews", "isEnabled": true},
        {"id": "3", "name": "basic_analysis", "description": "Basic performance analysis", "category": "analysis", "isEnabled": true},
        {"id": "5", "name": "detailed_reports", "description": "Detailed performance reports", "category": "reporting", "isEnabled": true},
        {"id": "6", "name": "export_reports", "description": "Export reports to PDF/CSV", "category": "reporting", "isEnabled": true}
    ]',
    '{
        "interviewsPerMonth": 15,
        "analysisReportsPerMonth": 15,
        "aiQuestionsPerInterview": 15,
        "recordingMinutesPerMonth": 300,
        "exportsPerMonth": 10,
        "maxInterviewDuration": 60,
        "advancedAnalytics": true,
        "prioritySupport": false,
        "customBranding": false
    }'
),
(
    'Premium',
    'Professional interview preparation with all features',
    'premium',
    4999,
    'usd',
    'monthly',
    '[
        {"id": "1", "name": "basic_interviews", "description": "Basic interview sessions", "category": "interviews", "isEnabled": true},
        {"id": "2", "name": "ai_questions", "description": "AI-generated questions", "category": "interviews", "isEnabled": true},
        {"id": "3", "name": "basic_analysis", "description": "Basic performance analysis", "category": "analysis", "isEnabled": true},
        {"id": "4", "name": "advanced_analysis", "description": "Advanced multi-modal analysis", "category": "analysis", "isEnabled": true},
        {"id": "5", "name": "detailed_reports", "description": "Detailed performance reports", "category": "reporting", "isEnabled": true},
        {"id": "6", "name": "export_reports", "description": "Export reports to PDF/CSV", "category": "reporting", "isEnabled": true},
        {"id": "7", "name": "priority_support", "description": "Priority customer support", "category": "support", "isEnabled": true},
        {"id": "8", "name": "custom_branding", "description": "Custom branding options", "category": "customization", "isEnabled": true}
    ]',
    '{
        "interviewsPerMonth": 100,
        "analysisReportsPerMonth": 100,
        "aiQuestionsPerInterview": 50,
        "recordingMinutesPerMonth": 1000,
        "exportsPerMonth": 50,
        "maxInterviewDuration": 120,
        "advancedAnalytics": true,
        "prioritySupport": true,
        "customBranding": true
    }'
)
ON CONFLICT (name) DO NOTHING;