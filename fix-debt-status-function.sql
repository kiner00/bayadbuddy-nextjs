-- Fix the update_debt_status function to properly handle debt_status enum
-- Run this in Supabase SQL Editor

-- Drop the existing function
DROP FUNCTION IF EXISTS update_debt_status() CASCADE;

-- Recreate the function with proper enum handling
CREATE OR REPLACE FUNCTION update_debt_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Update debt status when payment is added/updated/deleted
    UPDATE debts 
    SET status = CASE 
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE debt_id = NEW.debt_id AND is_active = true) >= amount THEN 'paid'::debt_status
        WHEN due_date < CURRENT_DATE THEN 'overdue'::debt_status
        ELSE 'active'::debt_status
    END
    WHERE id = NEW.debt_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
CREATE TRIGGER update_debt_status_trigger
    AFTER INSERT OR UPDATE OR DELETE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION update_debt_status();

-- Verify the function was updated
SELECT 
    proname,
    prosrc 
FROM pg_proc 
WHERE proname = 'update_debt_status'; 