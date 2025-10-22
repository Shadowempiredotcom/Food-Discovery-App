-- Migration: Create notification-related tables
-- Description: Tables for push tokens and notification settings

-- Create push_tokens table for storing device push notification tokens
CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  token TEXT NOT NULL,
  platform VARCHAR(20) NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  device_id TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Ensure one active token per user per device
  UNIQUE(user_id, device_id, token)
);

-- Create notification_settings table for user notification preferences
CREATE TABLE IF NOT EXISTS notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  
  -- Notification type preferences
  likes BOOLEAN DEFAULT true,
  comments BOOLEAN DEFAULT true,
  follows BOOLEAN DEFAULT true,
  new_posts BOOLEAN DEFAULT true,
  
  -- Quiet hours settings
  quiet_hours_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME DEFAULT '22:00',
  quiet_hours_end TIME DEFAULT '08:00',
  
  -- Frequency settings
  digest_enabled BOOLEAN DEFAULT false,
  digest_frequency VARCHAR(20) DEFAULT 'daily' CHECK (digest_frequency IN ('daily', 'weekly')),
  digest_time TIME DEFAULT '09:00',
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create notification_history table for tracking sent notifications
CREATE TABLE IF NOT EXISTS notification_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  sender_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  
  -- Notification details
  type VARCHAR(50) NOT NULL CHECK (type IN ('like', 'comment', 'follow', 'new_post')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB,
  
  -- Related entities
  post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
  comment_id UUID REFERENCES comments(id) ON DELETE SET NULL,
  
  -- Delivery status
  sent_at TIMESTAMP DEFAULT NOW(),
  delivered_at TIMESTAMP,
  read_at TIMESTAMP,
  clicked_at TIMESTAMP,
  
  -- Metadata
  push_token_used TEXT,
  error_message TEXT,
  
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_active ON push_tokens(user_id, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_push_tokens_platform ON push_tokens(platform);

CREATE INDEX IF NOT EXISTS idx_notification_settings_user_id ON notification_settings(user_id);

CREATE INDEX IF NOT EXISTS idx_notification_history_recipient ON notification_history(recipient_user_id);
CREATE INDEX IF NOT EXISTS idx_notification_history_sender ON notification_history(sender_user_id);
CREATE INDEX IF NOT EXISTS idx_notification_history_type ON notification_history(type);
CREATE INDEX IF NOT EXISTS idx_notification_history_post ON notification_history(post_id);
CREATE INDEX IF NOT EXISTS idx_notification_history_sent_at ON notification_history(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_notification_history_unread ON notification_history(recipient_user_id, read_at) WHERE read_at IS NULL;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_push_tokens_updated_at 
  BEFORE UPDATE ON push_tokens 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_settings_updated_at 
  BEFORE UPDATE ON notification_settings 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to clean up old inactive tokens
CREATE OR REPLACE FUNCTION cleanup_inactive_tokens()
RETURNS void AS $$
BEGIN
  DELETE FROM push_tokens 
  WHERE is_active = false 
    AND updated_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;

-- Create function to get user notification preferences
CREATE OR REPLACE FUNCTION get_user_notification_settings(user_uuid UUID)
RETURNS TABLE (
  likes BOOLEAN,
  comments BOOLEAN,
  follows BOOLEAN,
  new_posts BOOLEAN,
  quiet_hours_enabled BOOLEAN,
  quiet_hours_start TIME,
  quiet_hours_end TIME
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(ns.likes, true),
    COALESCE(ns.comments, true),
    COALESCE(ns.follows, true),
    COALESCE(ns.new_posts, true),
    COALESCE(ns.quiet_hours_enabled, false),
    COALESCE(ns.quiet_hours_start, '22:00'::TIME),
    COALESCE(ns.quiet_hours_end, '08:00'::TIME)
  FROM users u
  LEFT JOIN notification_settings ns ON u.id = ns.user_id
  WHERE u.id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- Create function to check if user should receive notifications (respects quiet hours)
CREATE OR REPLACE FUNCTION should_send_notification(
  user_uuid UUID,
  notification_type VARCHAR(50)
) RETURNS BOOLEAN AS $$
DECLARE
  settings RECORD;
  current_hour TIME;
  should_send BOOLEAN := false;
BEGIN
  -- Get user settings
  SELECT * INTO settings FROM get_user_notification_settings(user_uuid);
  
  -- Check if notification type is enabled
  CASE notification_type
    WHEN 'like' THEN should_send := settings.likes;
    WHEN 'comment' THEN should_send := settings.comments;
    WHEN 'follow' THEN should_send := settings.follows;
    WHEN 'new_post' THEN should_send := settings.new_posts;
    ELSE should_send := false;
  END CASE;
  
  -- If notification type is disabled, return false
  IF NOT should_send THEN
    RETURN false;
  END IF;
  
  -- Check quiet hours if enabled
  IF settings.quiet_hours_enabled THEN
    current_hour := CURRENT_TIME;
    
    -- Handle quiet hours that span midnight
    IF settings.quiet_hours_start > settings.quiet_hours_end THEN
      -- Quiet hours span midnight (e.g., 22:00 to 08:00)
      IF current_hour >= settings.quiet_hours_start OR current_hour <= settings.quiet_hours_end THEN
        RETURN false;
      END IF;
    ELSE
      -- Quiet hours within same day (e.g., 13:00 to 15:00)
      IF current_hour >= settings.quiet_hours_start AND current_hour <= settings.quiet_hours_end THEN
        RETURN false;
      END IF;
    END IF;
  END IF;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Create function to get active push tokens for a user
CREATE OR REPLACE FUNCTION get_user_push_tokens(user_uuid UUID)
RETURNS TABLE (
  token TEXT,
  platform VARCHAR(20)
) AS $$
BEGIN
  RETURN QUERY
  SELECT pt.token, pt.platform
  FROM push_tokens pt
  WHERE pt.user_id = user_uuid 
    AND pt.is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON push_tokens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notification_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notification_history TO authenticated;

-- Row Level Security policies
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_history ENABLE ROW LEVEL SECURITY;

-- Push tokens policies
CREATE POLICY "Users can manage their own push tokens" ON push_tokens
  FOR ALL USING (auth.uid() = user_id);

-- Notification settings policies  
CREATE POLICY "Users can manage their own notification settings" ON notification_settings
  FOR ALL USING (auth.uid() = user_id);

-- Notification history policies
CREATE POLICY "Users can view their own notification history" ON notification_history
  FOR SELECT USING (auth.uid() = recipient_user_id);

CREATE POLICY "System can insert notification history" ON notification_history
  FOR INSERT WITH CHECK (true);

-- Comments
COMMENT ON TABLE push_tokens IS 'Stores push notification tokens for user devices';
COMMENT ON TABLE notification_settings IS 'User preferences for different types of notifications';
COMMENT ON TABLE notification_history IS 'History of sent notifications for analytics and debugging';

COMMENT ON FUNCTION cleanup_inactive_tokens() IS 'Removes inactive push tokens older than 30 days';
COMMENT ON FUNCTION get_user_notification_settings(UUID) IS 'Gets notification settings for a user with defaults';
COMMENT ON FUNCTION should_send_notification(UUID, VARCHAR) IS 'Checks if a notification should be sent based on user preferences and quiet hours';
COMMENT ON FUNCTION get_user_push_tokens(UUID) IS 'Gets active push tokens for a user';