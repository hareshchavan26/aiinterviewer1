-- Insert default subscription plans
INSERT INTO subscription_plans (id, name, description, price, currency, interval, interviews_per_month, recording_duration, report_retention, advanced_analytics, priority_support, active) VALUES
(uuid_generate_v4(), 'Free', 'Basic plan for getting started', 0.00, 'USD', 'month', 3, 30, 30, FALSE, FALSE, TRUE),
(uuid_generate_v4(), 'Pro', 'Professional plan for serious practice', 19.99, 'USD', 'month', 20, 60, 90, TRUE, FALSE, TRUE),
(uuid_generate_v4(), 'Premium', 'Premium plan with unlimited features', 49.99, 'USD', 'month', 100, 120, 365, TRUE, TRUE, TRUE),
(uuid_generate_v4(), 'Pro Annual', 'Professional plan billed annually', 199.99, 'USD', 'year', 20, 60, 90, TRUE, FALSE, TRUE),
(uuid_generate_v4(), 'Premium Annual', 'Premium plan billed annually', 499.99, 'USD', 'year', 100, 120, 365, TRUE, TRUE, TRUE);

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update updated_at columns
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_oauth_accounts_updated_at BEFORE UPDATE ON oauth_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_subscription_plans_updated_at BEFORE UPDATE ON subscription_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_interview_sessions_updated_at BEFORE UPDATE ON interview_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create a function to automatically create user preferences when a user is created
CREATE OR REPLACE FUNCTION create_user_preferences()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_preferences (user_id) VALUES (NEW.id);
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically create user preferences
CREATE TRIGGER create_user_preferences_trigger AFTER INSERT ON users FOR EACH ROW EXECUTE FUNCTION create_user_preferences();

-- Create a function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
    DELETE FROM sessions WHERE expires_at < NOW();
END;
$$ language 'plpgsql';

-- Create a function to clean up expired tokens
CREATE OR REPLACE FUNCTION cleanup_expired_tokens()
RETURNS void AS $$
BEGIN
    UPDATE users SET 
        email_verification_token = NULL,
        email_verification_expires_at = NULL
    WHERE email_verification_expires_at < NOW();
    
    UPDATE users SET 
        password_reset_token = NULL,
        password_reset_expires_at = NULL
    WHERE password_reset_expires_at < NOW();
    
    UPDATE users SET 
        magic_link_token = NULL,
        magic_link_expires_at = NULL
    WHERE magic_link_expires_at < NOW();
END;
$$ language 'plpgsql';