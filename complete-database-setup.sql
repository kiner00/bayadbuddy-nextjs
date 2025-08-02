-- Complete Database Setup for Bayad Buddy
-- ⚠️ WARNING: This will delete ALL data and recreate everything from scratch
-- Run this in Supabase SQL Editor to completely reset your database

-- ========================================
-- STEP 1: DROP EVERYTHING (SAFELY)
-- ========================================

-- Drop all triggers ONLY IF the related tables exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'borrowers') THEN
        EXECUTE 'DROP TRIGGER IF EXISTS update_borrowers_updated_at ON borrowers CASCADE';
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'debts') THEN
        EXECUTE 'DROP TRIGGER IF EXISTS update_debts_updated_at ON debts CASCADE';
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payments') THEN
        EXECUTE 'DROP TRIGGER IF EXISTS update_payments_updated_at ON payments CASCADE';
        EXECUTE 'DROP TRIGGER IF EXISTS update_debt_status_trigger ON payments CASCADE';
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reminders') THEN
        EXECUTE 'DROP TRIGGER IF EXISTS update_reminders_updated_at ON reminders CASCADE';
    END IF;
END $$;

-- Drop all functions
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS calculate_interest(DECIMAL, interest_type, DECIMAL) CASCADE;
DROP FUNCTION IF EXISTS update_debt_status() CASCADE;

-- Drop all views
DROP VIEW IF EXISTS debt_summary CASCADE;

-- Drop all tables (in correct order due to foreign key constraints)
DROP TABLE IF EXISTS reminders CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS debts CASCADE;
DROP TABLE IF EXISTS borrowers CASCADE;

-- Drop all custom types (this will also drop any dependent objects)
DROP TYPE IF EXISTS debt_status CASCADE;
DROP TYPE IF EXISTS interest_type CASCADE;

-- Drop all indexes (they should be dropped with tables, but just to be sure)
-- Note: Indexes are automatically dropped when their tables are dropped

-- ========================================
-- STEP 2: VERIFY CLEAN STATE
-- ========================================

-- Check if any tables remain
SELECT 
    schemaname,
    tablename 
FROM pg_tables 
WHERE schemaname = 'public' 
    AND tablename IN ('borrowers', 'debts', 'payments', 'reminders');

-- Check if any custom types remain
SELECT 
    typname 
FROM pg_type 
WHERE typname IN ('interest_type', 'debt_status');

-- ========================================
-- STEP 3: CREATE FRESH DATABASE STRUCTURE
-- ========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types with ALL enum values
CREATE TYPE interest_type AS ENUM ('no_interest', 'fixed', 'percentage', 'monthly_installment');
CREATE TYPE debt_status AS ENUM ('active', 'paid', 'overdue');

-- Create borrowers table
CREATE TABLE borrowers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create debts table
CREATE TABLE debts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    borrower_id UUID REFERENCES borrowers(id) ON DELETE CASCADE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    interest_type interest_type NOT NULL DEFAULT 'no_interest',
    interest_rate DECIMAL(10,2) DEFAULT 0,
    due_date DATE NOT NULL,
    status debt_status DEFAULT 'active',
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create payments table
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    debt_id UUID REFERENCES debts(id) ON DELETE CASCADE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    payment_date DATE NOT NULL,
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create reminders table (for future use)
CREATE TABLE reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    debt_id UUID REFERENCES debts(id) ON DELETE CASCADE NOT NULL,
    reminder_date DATE NOT NULL,
    reminder_type VARCHAR(50) NOT NULL, -- 'sms', 'email', 'push'
    message TEXT,
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================
-- STEP 4: CREATE INDEXES FOR PERFORMANCE
-- ========================================

-- Create indexes for better performance
CREATE INDEX idx_borrowers_user_id ON borrowers(user_id);
CREATE INDEX idx_borrowers_is_active ON borrowers(is_active);
CREATE INDEX idx_debts_user_id ON debts(user_id);
CREATE INDEX idx_debts_borrower_id ON debts(borrower_id);
CREATE INDEX idx_debts_status ON debts(status);
CREATE INDEX idx_debts_due_date ON debts(due_date);
CREATE INDEX idx_debts_is_active ON debts(is_active);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_debt_id ON payments(debt_id);
CREATE INDEX idx_payments_payment_date ON payments(payment_date);
CREATE INDEX idx_payments_is_active ON payments(is_active);

-- ========================================
-- STEP 5: CREATE FUNCTIONS
-- ========================================

-- Function to update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to calculate interest
CREATE OR REPLACE FUNCTION calculate_interest(
    principal_amount DECIMAL,
    interest_type interest_type,
    interest_rate DECIMAL
)
RETURNS DECIMAL AS $$
BEGIN
    IF interest_type = 'no_interest' THEN
        RETURN 0;
    ELSIF interest_type = 'fixed' THEN
        RETURN interest_rate;
    ELSIF interest_type = 'percentage' THEN
        RETURN (principal_amount * interest_rate) / 100;
    ELSIF interest_type = 'monthly_installment' THEN
        RETURN (principal_amount * interest_rate) / 100;
    ELSE
        RETURN 0;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update debt status based on payments
CREATE OR REPLACE FUNCTION update_debt_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Update debt status when payment is added/updated/deleted
    UPDATE debts 
    SET status = CASE 
        WHEN (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE debt_id = NEW.debt_id AND is_active = true) >= amount THEN 'paid'
        WHEN due_date < CURRENT_DATE THEN 'overdue'
        ELSE 'active'
    END
    WHERE id = NEW.debt_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- STEP 6: CREATE TRIGGERS
-- ========================================

-- Create triggers for updated_at
CREATE TRIGGER update_borrowers_updated_at BEFORE UPDATE ON borrowers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_debts_updated_at BEFORE UPDATE ON debts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_reminders_updated_at BEFORE UPDATE ON reminders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to update debt status after payment changes
CREATE TRIGGER update_debt_status_trigger
    AFTER INSERT OR UPDATE OR DELETE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION update_debt_status();

-- ========================================
-- STEP 7: ENABLE ROW LEVEL SECURITY
-- ========================================

-- Enable Row Level Security (RLS)
ALTER TABLE borrowers ENABLE ROW LEVEL SECURITY;
ALTER TABLE debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for borrowers
CREATE POLICY "Users can view their own borrowers" ON borrowers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own borrowers" ON borrowers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own borrowers" ON borrowers FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own borrowers" ON borrowers FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for debts
CREATE POLICY "Users can view their own debts" ON debts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own debts" ON debts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own debts" ON debts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own debts" ON debts FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for payments
CREATE POLICY "Users can view their own payments" ON payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own payments" ON payments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own payments" ON payments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own payments" ON payments FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for reminders
CREATE POLICY "Users can view their own reminders" ON reminders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own reminders" ON reminders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own reminders" ON reminders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reminders" ON reminders FOR DELETE USING (auth.uid() = user_id);

-- ========================================
-- STEP 8: CREATE VIEWS
-- ========================================

-- Create a view for debt summary
CREATE VIEW debt_summary AS
SELECT 
    d.id,
    d.user_id,
    d.borrower_id,
    b.name as borrower_name,
    b.phone as borrower_phone,
    d.amount,
    d.interest_type,
    d.interest_rate,
    d.due_date,
    d.status,
    d.notes,
    d.created_at,
    COALESCE(SUM(p.amount), 0) as total_paid,
    d.amount - COALESCE(SUM(p.amount), 0) as remaining_balance
FROM debts d
LEFT JOIN borrowers b ON d.borrower_id = b.id
LEFT JOIN payments p ON d.id = p.debt_id AND p.is_active = true
WHERE d.is_active = true
GROUP BY d.id, b.name, b.phone;

-- ========================================
-- STEP 9: GRANT PERMISSIONS
-- ========================================

-- Grant permissions
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

-- ========================================
-- STEP 10: FINAL VERIFICATION
-- ========================================

-- Verify tables were created
SELECT 
    'Tables created:' as info,
    string_agg(tablename, ', ' ORDER BY tablename) as tables
FROM pg_tables 
WHERE schemaname = 'public' 
    AND tablename IN ('borrowers', 'debts', 'payments', 'reminders');

-- Verify custom types were created
SELECT 
    'Custom types created:' as info,
    string_agg(typname, ', ' ORDER BY typname) as types
FROM pg_type 
WHERE typname IN ('interest_type', 'debt_status');

-- Verify the enum values exist
SELECT 
    'Interest type enum values:' as info,
    string_agg(enumlabel, ', ' ORDER BY enumsortorder) as values
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'interest_type');

-- Show final success message
SELECT '🎉 Database setup completed successfully! All tables, types, and functions created.' as status; 