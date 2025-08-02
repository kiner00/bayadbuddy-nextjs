"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import {
  DollarSign,
  Calendar,
  ArrowLeft,
  Loader2,
  CheckCircle,
  XCircle,
  Calculator,
  User,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Debt {
  id: string;
  borrower_name: string;
  amount: number;
  interest_type: string;
  interest_rate: number;
  due_date: string;
  status: string;
  total_paid: number;
  remaining_balance: number;
}

function AddPaymentForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [fetchingDebts, setFetchingDebts] = useState(true);
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    debt_id: "",
    amount: "",
    payment_date: new Date().toISOString().split("T")[0],
    notes: "",
  });

  useEffect(() => {
    fetchDebts();
  }, [user]);

  // Handle debt_id from URL parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const debtId = urlParams.get("debt_id");
    if (debtId && debts.length > 0) {
      const debt = debts.find((d) => d.id === debtId);
      if (debt) {
        setFormData((prev) => ({ ...prev, debt_id: debtId }));
        setSelectedDebt(debt);
      }
    }
  }, [debts]);

  const fetchDebts = async () => {
    if (!user) return;

    try {
      setFetchingDebts(true);
      const { data, error } = await supabase
        .from("debts")
        .select(
          `
          *,
          borrowers:borrowers(
            name
          )
        `
        )
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("due_date", { ascending: true });

      if (error) throw error;

      // Process the data to calculate remaining balance
      const processedDebts =
        data?.map(async (debt) => {
          // Get total paid for this debt
          const { data: payments } = await supabase
            .from("payments")
            .select("amount")
            .eq("debt_id", debt.id)
            .eq("is_active", true);

          const totalPaid =
            payments?.reduce((sum, payment) => sum + payment.amount, 0) || 0;
          const remainingBalance = debt.amount - totalPaid;

          return {
            id: debt.id,
            borrower_name: debt.borrowers?.name || "Unknown",
            amount: debt.amount,
            interest_type: debt.interest_type,
            interest_rate: debt.interest_rate,
            due_date: debt.due_date,
            status: debt.status as string,
            total_paid: totalPaid,
            remaining_balance: remainingBalance,
          };
        }) || [];

      const resolvedDebts = await Promise.all(processedDebts);
      setDebts(resolvedDebts);
    } catch (error: any) {
      console.error("Error fetching debts:", error);
      setMessage({
        type: "error",
        text: "Failed to load debts. Please try again.",
      });
    } finally {
      setFetchingDebts(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Update selected debt when debt_id changes
    if (name === "debt_id") {
      const debt = debts.find((d) => d.id === value);
      setSelectedDebt(debt || null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (!user) {
        throw new Error("User not authenticated");
      }

      if (!formData.debt_id) {
        throw new Error("Please select a debt");
      }

      const paymentAmount = parseFloat(formData.amount);
      if (paymentAmount <= 0) {
        throw new Error("Payment amount must be greater than 0");
      }

      if (selectedDebt && paymentAmount > selectedDebt.remaining_balance) {
        throw new Error("Payment amount cannot exceed remaining balance");
      }

      const { data, error } = await supabase
        .from("payments")
        .insert({
          debt_id: formData.debt_id,
          amount: paymentAmount,
          payment_date: formData.payment_date,
          notes: formData.notes || null,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setMessage({
        type: "success",
        text: "Payment recorded successfully!",
      });

      // Redirect to payments list after a short delay
      setTimeout(() => {
        router.push("/payments");
      }, 1500);
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.message || "Failed to record payment. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="secondary">Active</Badge>;
      case "overdue":
        return <Badge variant="destructive">Overdue</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm">
          <Link href="/payments">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Payments
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Record Payment</h1>
          <p className="text-muted-foreground">
            Record a payment for an existing debt
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <DollarSign className="h-5 w-5" />
              <span>Payment Information</span>
            </CardTitle>
            <CardDescription>
              Select a debt and record the payment details
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Debt Selection */}
              <div className="space-y-2">
                <label htmlFor="debt_id" className="text-sm font-medium">
                  Select Debt *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <select
                    id="debt_id"
                    name="debt_id"
                    value={formData.debt_id}
                    onChange={handleInputChange}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-10 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    required
                    disabled={fetchingDebts}
                  >
                    <option value="">Select a debt</option>
                    {debts.map((debt) => (
                      <option key={debt.id} value={debt.id}>
                        {debt.borrower_name} - {formatCurrency(debt.amount)}{" "}
                        (Due: {formatDate(debt.due_date)})
                      </option>
                    ))}
                  </select>
                </div>
                {fetchingDebts && (
                  <p className="text-xs text-muted-foreground">
                    Loading debts...
                  </p>
                )}
                {debts.length === 0 && !fetchingDebts && (
                  <p className="text-xs text-muted-foreground">
                    No active debts found. Create a debt first.
                  </p>
                )}
              </div>

              {/* Payment Amount */}
              <div className="space-y-2">
                <label htmlFor="amount" className="text-sm font-medium">
                  Payment Amount *
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    id="amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    max={selectedDebt?.remaining_balance || 0}
                    placeholder="Enter payment amount"
                    value={formData.amount}
                    onChange={handleInputChange}
                    className="pl-10"
                    required
                  />
                </div>
                {selectedDebt && (
                  <p className="text-xs text-muted-foreground">
                    Maximum payment:{" "}
                    {formatCurrency(selectedDebt.remaining_balance)}
                  </p>
                )}
              </div>

              {/* Payment Date */}
              <div className="space-y-2">
                <label htmlFor="payment_date" className="text-sm font-medium">
                  Payment Date *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    id="payment_date"
                    name="payment_date"
                    type="date"
                    value={formData.payment_date}
                    onChange={handleInputChange}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <label htmlFor="notes" className="text-sm font-medium">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  placeholder="Add any notes about this payment"
                  value={formData.notes}
                  onChange={handleInputChange}
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  rows={3}
                />
              </div>

              {/* Message */}
              {message && (
                <div className="p-4 rounded-md border">
                  <div className="flex items-center space-x-2">
                    {message.type === "success" ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <Badge
                      variant={
                        message.type === "success" ? "default" : "destructive"
                      }
                    >
                      {message.text}
                    </Badge>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex gap-4">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Recording Payment...
                    </>
                  ) : (
                    "Record Payment"
                  )}
                </Button>
                <Button type="button" variant="outline">
                  <Link href="/payments">Cancel</Link>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Debt Information Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calculator className="h-5 w-5" />
              <span>Debt Information</span>
            </CardTitle>
            <CardDescription>
              Review the debt details before recording payment
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedDebt ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Borrower:</span>
                  <span className="font-medium">
                    {selectedDebt.borrower_name}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Original Amount:</span>
                  <span className="font-medium">
                    {formatCurrency(selectedDebt.amount)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Paid:</span>
                  <span className="font-medium">
                    {formatCurrency(selectedDebt.total_paid)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    Remaining Balance:
                  </span>
                  <span className="font-bold text-lg">
                    {formatCurrency(selectedDebt.remaining_balance)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Due Date:</span>
                  <span className="font-medium">
                    {formatDate(selectedDebt.due_date)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Status:</span>
                  {getStatusBadge(selectedDebt.status)}
                </div>

                {formData.amount && (
                  <div className="pt-4 border-t">
                    <div className="space-y-2">
                      <span className="text-sm font-medium">
                        Payment Preview:
                      </span>
                      <div className="text-sm text-muted-foreground">
                        <div className="flex justify-between">
                          <span>Payment Amount:</span>
                          <span className="font-medium">
                            {formatCurrency(parseFloat(formData.amount) || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>New Balance:</span>
                          <span className="font-medium">
                            {formatCurrency(
                              selectedDebt.remaining_balance -
                                (parseFloat(formData.amount) || 0)
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Select a debt to view details
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AddPaymentPage() {
  return (
    <ProtectedRoute>
      <AddPaymentForm />
    </ProtectedRoute>
  );
}
