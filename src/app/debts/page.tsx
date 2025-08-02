"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import {
  FileText,
  Plus,
  Search,
  Filter,
  Calendar,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  MoreHorizontal,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Debt {
  id: string;
  borrower_id: string;
  borrower_name: string;
  borrower_phone: string;
  amount: number;
  interest_type: "fixed" | "percentage";
  interest_rate: number;
  due_date: string;
  status: "active" | "paid" | "overdue";
  notes: string | null;
  created_at: string;
  total_paid?: number;
  remaining_balance?: number;
}

function DebtsContent() {
  const { user } = useAuth();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDebts();
  }, [user]);

  const fetchDebts = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch debts with borrower information and payment summary
      const { data, error } = await supabase
        .from("debts")
        .select(
          `
          *,
          borrowers:borrowers(
            name,
            phone
          ),
          payments:payments(
            amount
          )
        `
        )
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Process the data to calculate totals and add borrower info
      const processedDebts =
        data?.map((debt) => {
          const totalPaid =
            debt.payments?.reduce(
              (sum: number, payment: any) => sum + (payment.amount || 0),
              0
            ) || 0;

          return {
            id: debt.id,
            borrower_id: debt.borrower_id,
            borrower_name: debt.borrowers?.name || "Unknown",
            borrower_phone: debt.borrowers?.phone || "",
            amount: debt.amount,
            interest_type: debt.interest_type,
            interest_rate: debt.interest_rate,
            due_date: debt.due_date,
            status: debt.status,
            notes: debt.notes,
            created_at: debt.created_at,
            total_paid: totalPaid,
            remaining_balance: debt.amount - totalPaid,
          };
        }) || [];

      setDebts(processedDebts);
    } catch (error: any) {
      setError(error.message || "Failed to fetch debts");
      console.error("Error fetching debts:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDebts = debts.filter(
    (debt) =>
      debt.borrower_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      debt.amount.toString().includes(searchTerm) ||
      debt.notes?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />
            Active
          </Badge>
        );
      case "overdue":
        return (
          <Badge variant="destructive">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Overdue
          </Badge>
        );
      case "paid":
        return (
          <Badge variant="default">
            <CheckCircle className="w-3 h-3 mr-1" />
            Paid
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getInterestDisplay = (type: string, rate: number) => {
    if (type === "no_interest") {
      return "No Interest";
    } else if (type === "percentage") {
      return `${rate}%`;
    } else if (type === "monthly_installment") {
      return `${rate}% monthly`;
    } else {
      return formatCurrency(rate);
    }
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading debts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Debts</h1>
          <p className="text-muted-foreground">
            Track and manage all your debt entries
          </p>
        </div>
        <Button asChild>
          <Link href="/debts/new">
            <Plus className="w-4 h-4 mr-2" />
            New Debt
          </Link>
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Search Debts</CardTitle>
          <CardDescription>
            Find debts by borrower name or amount
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search debts..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error Message */}
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Debts List */}
      {filteredDebts.length > 0 ? (
        <div className="space-y-4">
          {filteredDebts.map((debt) => (
            <Card key={debt.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-lg">
                            {debt.borrower_name}
                          </h3>
                          {getStatusBadge(debt.status)}
                        </div>
                        <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <DollarSign className="h-4 w-4" />
                            <span>{formatCurrency(debt.amount)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-4 w-4" />
                            <span>Due: {formatDate(debt.due_date)}</span>
                          </div>
                          <div>
                            Interest:{" "}
                            {getInterestDisplay(
                              debt.interest_type,
                              debt.interest_rate
                            )}
                          </div>
                        </div>
                        {debt.notes && (
                          <p className="text-sm text-muted-foreground mt-2">
                            {debt.notes}
                          </p>
                        )}
                        {debt.total_paid !== undefined && (
                          <div className="mt-2 text-sm">
                            <span className="text-muted-foreground">
                              Paid:{" "}
                            </span>
                            <span className="font-medium">
                              {formatCurrency(debt.total_paid)}
                            </span>
                            <span className="text-muted-foreground ml-2">
                              Remaining:{" "}
                            </span>
                            <span className="font-medium">
                              {formatCurrency(debt.remaining_balance || 0)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/payments/new?debt_id=${debt.id}`}>
                        Record Payment
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Empty State */
        <Card className="text-center py-12">
          <CardContent>
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchTerm ? "No debts found" : "No debts yet"}
            </h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm
                ? "Try adjusting your search terms"
                : "Start by creating your first debt entry to track payments and schedules."}
            </p>
            {!searchTerm && (
              <Button asChild>
                <Link href="/debts/new">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Debt
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Active Debts
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                debts
                  .filter((d) => d.status === "active")
                  .reduce((sum, d) => sum + d.amount, 0)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {debts.filter((d) => d.status === "active").length} active debts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Overdue Amount
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {formatCurrency(
                debts
                  .filter((d) => d.status === "overdue")
                  .reduce((sum, d) => sum + d.amount, 0)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {debts.filter((d) => d.status === "overdue").length} overdue debts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Collected
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                debts
                  .filter((d) => d.status === "paid")
                  .reduce((sum, d) => sum + d.amount, 0)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {debts.filter((d) => d.status === "paid").length} paid debts
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DebtsPage() {
  return (
    <ProtectedRoute>
      <DebtsContent />
    </ProtectedRoute>
  );
}
