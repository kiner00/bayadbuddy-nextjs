-- Enhanced Reminders System for Bayad Buddy
-- Run this in Supabase SQL Editor to add smart reminder functionality

-- ========================================
-- STEP 1: ENHANCE REMINDERS TABLE
-- ========================================

-- Drop existing reminders table if it exists
DROP TABLE IF EXISTS reminders CASCADE;

-- Create enhanced reminders table
CREATE TABLE reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    debt_id UUID REFERENCES debts(id) ON DELETE CASCADE NOT NULL,
    reminder_type VARCHAR(50) NOT NULL CHECK (reminder_type IN ('payment_due', 'overdue', 'custom')),
    reminder_date DATE NOT NULL,
    reminder_time TIME DEFAULT '09:00:00',
    message TEXT,
    notification_method VARCHAR(20) DEFAULT 'email' CHECK (notification_method IN ('email', 'sms', 'both')),
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================
-- STEP 2: CREATE REMINDER SETTINGS TABLE
-- ========================================

CREATE TABLE reminder_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
    email_notifications BOOLEAN DEFAULT true,
    sms_notifications BOOLEAN DEFAULT false,
    payment_due_reminder_days INTEGER DEFAULT 3,
    overdue_reminder_days INTEGER DEFAULT 1,
    reminder_time TIME DEFAULT '09:00:00',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================
-- STEP 3: CREATE INDEXES
-- ========================================

CREATE INDEX idx_reminders_user_id ON reminders(user_id);
CREATE INDEX idx_reminders_debt_id ON reminders(debt_id);
CREATE INDEX idx_reminders_reminder_date ON reminders(reminder_date);
CREATE INDEX idx_reminders_is_sent ON reminders(is_sent);
CREATE INDEX idx_reminders_is_active ON reminders(is_active);
CREATE INDEX idx_reminder_settings_user_id ON reminder_settings(user_id);

-- ========================================
-- STEP 4: CREATE FUNCTIONS
-- ========================================

-- Function to create automatic reminders for new debts
CREATE OR REPLACE FUNCTION create_debt_reminders()
RETURNS TRIGGER AS $$
DECLARE
    user_settings RECORD;
    reminder_date DATE;
BEGIN
    -- Get user's reminder settings
    SELECT * INTO user_settings 
    FROM reminder_settings 
    WHERE user_id = NEW.user_id;
    
    -- If no settings exist, create default settings
    IF NOT FOUND THEN
        INSERT INTO reminder_settings (user_id) VALUES (NEW.user_id);
        SELECT * INTO user_settings 
        FROM reminder_settings 
        WHERE user_id = NEW.user_id;
    END IF;
    
    -- Create payment due reminder
    IF user_settings.payment_due_reminder_days > 0 THEN
        reminder_date := NEW.due_date - INTERVAL '1 day' * user_settings.payment_due_reminder_days;
        
        INSERT INTO reminders (
            user_id, 
            debt_id, 
            reminder_type, 
            reminder_date, 
            reminder_time,
            message,
            notification_method
        ) VALUES (
            NEW.user_id,
            NEW.id,
            'payment_due',
            reminder_date,
            user_settings.reminder_time,
            'Payment due for debt: ' || NEW.amount || ' on ' || NEW.due_date,
            CASE 
                WHEN user_settings.email_notifications AND user_settings.sms_notifications THEN 'both'
                WHEN user_settings.sms_notifications THEN 'sms'
                ELSE 'email'
            END
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to create overdue reminders
CREATE OR REPLACE FUNCTION create_overdue_reminders()
RETURNS TRIGGER AS $$
DECLARE
    user_settings RECORD;
    reminder_date DATE;
BEGIN
    -- Only create overdue reminder if status changed to overdue
    IF NEW.status = 'overdue' AND (OLD.status IS NULL OR OLD.status != 'overdue') THEN
        -- Get user's reminder settings
        SELECT * INTO user_settings 
        FROM reminder_settings 
        WHERE user_id = NEW.user_id;
        
        -- If no settings exist, create default settings
        IF NOT FOUND THEN
            INSERT INTO reminder_settings (user_id) VALUES (NEW.user_id);
            SELECT * INTO user_settings 
            FROM reminder_settings 
            WHERE user_id = NEW.user_id;
        END IF;
        
        -- Create overdue reminder
        IF user_settings.overdue_reminder_days > 0 THEN
            reminder_date := CURRENT_DATE + INTERVAL '1 day' * user_settings.overdue_reminder_days;
            
            INSERT INTO reminders (
                user_id, 
                debt_id, 
                reminder_type, 
                reminder_date, 
                reminder_time,
                message,
                notification_method
            ) VALUES (
                NEW.user_id,
                NEW.id,
                'overdue',
                reminder_date,
                user_settings.reminder_time,
                'OVERDUE: Payment of ' || NEW.amount || ' was due on ' || NEW.due_date,
                CASE 
                    WHEN user_settings.email_notifications AND user_settings.sms_notifications THEN 'both'
                    WHEN user_settings.sms_notifications THEN 'sms'
                    ELSE 'email'
                END
            );
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to mark reminders as sent
CREATE OR REPLACE FUNCTION mark_reminder_sent(reminder_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE reminders 
    SET is_sent = true, sent_at = NOW()
    WHERE id = reminder_id;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- STEP 5: CREATE TRIGGERS
-- ========================================

-- Trigger to create reminders when new debt is added
CREATE TRIGGER create_debt_reminders_trigger
    AFTER INSERT ON debts
    FOR EACH ROW
    EXECUTE FUNCTION create_debt_reminders();

-- Trigger to create overdue reminders when debt status changes
CREATE TRIGGER create_overdue_reminders_trigger
    AFTER UPDATE ON debts
    FOR EACH ROW
    EXECUTE FUNCTION create_overdue_reminders();

-- Trigger for updated_at on reminders
CREATE TRIGGER update_reminders_updated_at 
    BEFORE UPDATE ON reminders 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger for updated_at on reminder_settings
CREATE TRIGGER update_reminder_settings_updated_at 
    BEFORE UPDATE ON reminder_settings 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- STEP 6: ENABLE ROW LEVEL SECURITY
-- ========================================

ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies for reminders
CREATE POLICY "Users can view their own reminders" ON reminders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own reminders" ON reminders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own reminders" ON reminders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reminders" ON reminders FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for reminder_settings
CREATE POLICY "Users can view their own reminder settings" ON reminder_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own reminder settings" ON reminder_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own reminder settings" ON reminder_settings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reminder settings" ON reminder_settings FOR DELETE USING (auth.uid() = user_id);

-- ========================================
-- STEP 7: CREATE VIEWS
-- ========================================

-- View for pending reminders
CREATE VIEW pending_reminders AS
SELECT 
    r.id,
    r.user_id,
    r.debt_id,
    r.reminder_type,
    r.reminder_date,
    r.reminder_time,
    r.message,
    r.notification_method,
    r.is_sent,
    r.sent_at,
    d.amount as debt_amount,
    d.due_date as debt_due_date,
    b.name as borrower_name,
    b.phone as borrower_phone
FROM reminders r
JOIN debts d ON r.debt_id = d.id
JOIN borrowers b ON d.borrower_id = b.id
WHERE r.is_active = true 
    AND r.is_sent = false
    AND r.reminder_date <= CURRENT_DATE
ORDER BY r.reminder_date ASC, r.reminder_time ASC;

-- ========================================
-- STEP 8: GRANT PERMISSIONS
-- ========================================

GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

-- ========================================
-- STEP 9: VERIFICATION
-- ========================================

-- Verify tables were created
SELECT 
    'Tables created:' as info,
    string_agg(tablename, ', ' ORDER BY tablename) as tables
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename IN ('reminders', 'reminder_settings');

-- Verify functions were created
SELECT 
    'Functions created:' as info,
    string_agg(proname, ', ' ORDER BY proname) as functions
FROM pg_proc
WHERE proname IN ('create_debt_reminders', 'create_overdue_reminders', 'mark_reminder_sent');

-- Show final success message
SELECT '🎉 Enhanced Reminders System setup completed successfully!' as status; 