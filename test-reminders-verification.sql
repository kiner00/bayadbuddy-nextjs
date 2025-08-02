-- Test Reminders System Verification
-- Run this in Supabase SQL Editor to verify everything is working

-- ========================================
-- STEP 1: VERIFY TABLES EXIST
-- ========================================

SELECT 
    'Tables Status:' as info,
    string_agg(tablename, ', ' ORDER BY tablename) as tables
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename IN ('reminders', 'reminder_settings', 'debts', 'borrowers', 'payments');

-- ========================================
-- STEP 2: VERIFY FUNCTIONS EXIST
-- ========================================

SELECT 
    'Functions Status:' as info,
    string_agg(proname, ', ' ORDER BY proname) as functions
FROM pg_proc
WHERE proname IN ('create_debt_reminders', 'create_overdue_reminders', 'mark_reminder_sent', 'update_updated_at_column');

-- ========================================
-- STEP 3: VERIFY TRIGGERS EXIST
-- ========================================

SELECT 
    'Triggers Status:' as info,
    string_agg(trigger_name, ', ' ORDER BY trigger_name) as triggers
FROM information_schema.triggers
WHERE trigger_schema = 'public'
    AND trigger_name IN ('create_debt_reminders_trigger', 'create_overdue_reminders_trigger', 'update_reminders_updated_at', 'update_reminder_settings_updated_at');

-- ========================================
-- STEP 4: VERIFY VIEWS EXIST
-- ========================================

SELECT 
    'Views Status:' as info,
    string_agg(viewname, ', ' ORDER BY viewname) as views
FROM pg_views
WHERE schemaname = 'public'
    AND viewname IN ('pending_reminders', 'debt_summary');

-- ========================================
-- STEP 5: CHECK SAMPLE DATA (if any)
-- ========================================

-- Check if there are any reminders
SELECT 
    'Reminders Count:' as info,
    COUNT(*) as count
FROM reminders;

-- Check if there are any reminder settings
SELECT 
    'Reminder Settings Count:' as info,
    COUNT(*) as count
FROM reminder_settings;

-- Check pending reminders
SELECT 
    'Pending Reminders:' as info,
    COUNT(*) as count
FROM pending_reminders;

-- ========================================
-- STEP 6: TEST FUNCTION CALLS
-- ========================================

-- Test the mark_reminder_sent function (this will only work if there are reminders)
DO $$
DECLARE
    reminder_id UUID;
BEGIN
    -- Get the first reminder if any exist
    SELECT id INTO reminder_id FROM reminders LIMIT 1;
    
    IF reminder_id IS NOT NULL THEN
        PERFORM mark_reminder_sent(reminder_id);
        RAISE NOTICE 'Successfully tested mark_reminder_sent function with reminder ID: %', reminder_id;
    ELSE
        RAISE NOTICE 'No reminders found to test mark_reminder_sent function';
    END IF;
END $$;

-- ========================================
-- STEP 7: FINAL STATUS
-- ========================================

SELECT '🎉 Reminders System Verification Complete!' as status; 