import { supabase } from "./supabase";
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";

export interface DashboardStats {
  totalDebts: number;
  totalBorrowers: number;
  totalCollections: number;
  activeDebts: number;
  overdueDebts: number;
  paidDebts: number;
  averagePayment: number;
  collectionRate: number;
}

export interface PaymentTrend {
  date: string;
  amount: number;
  count: number;
}

export interface DebtStatusData {
  name: string;
  value: number;
  color: string;
}

export interface RecentActivity {
  id: string;
  type: "debt" | "payment" | "borrower";
  title: string;
  amount?: number;
  date: string;
  status?: string;
}

export class DashboardService {
  static async getDashboardStats(userId: string): Promise<DashboardStats> {
    try {
      // Get total debts
      const { count: totalDebts } = await supabase
        .from("debts")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_active", true);

      // Get total borrowers
      const { count: totalBorrowers } = await supabase
        .from("borrowers")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_active", true);

      // Get total collections
      const { data: payments } = await supabase
        .from("payments")
        .select("amount")
        .eq("user_id", userId)
        .eq("is_active", true);

      const totalCollections = payments?.reduce((sum, payment) => sum + payment.amount, 0) || 0;

      // Get debt status counts
      const { data: debts } = await supabase
        .from("debts")
        .select("status, amount")
        .eq("user_id", userId)
        .eq("is_active", true);

      const activeDebts = debts?.filter(d => d.status === "active").length || 0;
      const overdueDebts = debts?.filter(d => d.status === "overdue").length || 0;
      const paidDebts = debts?.filter(d => d.status === "paid").length || 0;

      // Calculate average payment
      const averagePayment = payments && payments.length > 0 
        ? totalCollections / payments.length 
        : 0;

      // Calculate collection rate
      const totalDebtAmount = debts?.reduce((sum, debt) => sum + debt.amount, 0) || 0;
      const collectionRate = totalDebtAmount > 0 
        ? (totalCollections / totalDebtAmount) * 100 
        : 0;

      return {
        totalDebts: totalDebts || 0,
        totalBorrowers: totalBorrowers || 0,
        totalCollections,
        activeDebts,
        overdueDebts,
        paidDebts,
        averagePayment,
        collectionRate,
      };
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      throw error;
    }
  }

  static async getPaymentTrends(userId: string, days: number = 30): Promise<PaymentTrend[]> {
    try {
      const endDate = new Date();
      const startDate = subDays(endDate, days);

      const { data: payments } = await supabase
        .from("payments")
        .select("amount, payment_date")
        .eq("user_id", userId)
        .eq("is_active", true)
        .gte("payment_date", format(startDate, "yyyy-MM-dd"))
        .lte("payment_date", format(endDate, "yyyy-MM-dd"))
        .order("payment_date", { ascending: true });

      // Group payments by date
      const groupedPayments = new Map<string, { amount: number; count: number }>();
      
      // Initialize all dates in range
      const dateRange = eachDayOfInterval({ start: startDate, end: endDate });
      dateRange.forEach(date => {
        groupedPayments.set(format(date, "yyyy-MM-dd"), { amount: 0, count: 0 });
      });

      // Add actual payment data
      payments?.forEach(payment => {
        const date = payment.payment_date;
        const existing = groupedPayments.get(date) || { amount: 0, count: 0 };
        groupedPayments.set(date, {
          amount: existing.amount + payment.amount,
          count: existing.count + 1,
        });
      });

      // Convert to array format
      return Array.from(groupedPayments.entries()).map(([date, data]) => ({
        date,
        amount: data.amount,
        count: data.count,
      }));
    } catch (error) {
      console.error("Error fetching payment trends:", error);
      throw error;
    }
  }

  static async getDebtStatusDistribution(userId: string): Promise<DebtStatusData[]> {
    try {
      const { data: debts } = await supabase
        .from("debts")
        .select("status, amount")
        .eq("user_id", userId)
        .eq("is_active", true);

      const statusMap = new Map<string, number>();
      
      debts?.forEach(debt => {
        const current = statusMap.get(debt.status) || 0;
        statusMap.set(debt.status, current + debt.amount);
      });

      const colors = {
        active: "#3b82f6",
        overdue: "#ef4444",
        paid: "#10b981",
      };

      return Array.from(statusMap.entries()).map(([status, amount]) => ({
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: amount,
        color: colors[status as keyof typeof colors] || "#6b7280",
      }));
    } catch (error) {
      console.error("Error fetching debt status distribution:", error);
      throw error;
    }
  }

  static async getRecentActivity(userId: string, limit: number = 10): Promise<RecentActivity[]> {
    try {
      const activities: RecentActivity[] = [];

      // Get recent debts
      const { data: recentDebts } = await supabase
        .from("debts")
        .select("id, amount, created_at, status, borrowers(name)")
        .eq("user_id", userId)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(limit);

      recentDebts?.forEach(debt => {
        activities.push({
          id: debt.id,
          type: "debt",
          title: `New debt: ${debt.borrowers?.name || "Unknown"}`,
          amount: debt.amount,
          date: debt.created_at,
          status: debt.status,
        });
      });

      // Get recent payments
      const { data: recentPayments } = await supabase
        .from("payments")
        .select("id, amount, payment_date, created_at, debts(borrowers(name))")
        .eq("user_id", userId)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(limit);

      recentPayments?.forEach(payment => {
        activities.push({
          id: payment.id,
          type: "payment",
          title: `Payment received: ${payment.debts?.borrowers?.name || "Unknown"}`,
          amount: payment.amount,
          date: payment.created_at,
        });
      });

      // Get recent borrowers
      const { data: recentBorrowers } = await supabase
        .from("borrowers")
        .select("id, name, created_at")
        .eq("user_id", userId)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(limit);

      recentBorrowers?.forEach(borrower => {
        activities.push({
          id: borrower.id,
          type: "borrower",
          title: `New borrower: ${borrower.name}`,
          date: borrower.created_at,
        });
      });

      // Sort by date and return top results
      return activities
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, limit);
    } catch (error) {
      console.error("Error fetching recent activity:", error);
      throw error;
    }
  }
} 