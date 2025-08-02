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
  FileText,
  User,
  DollarSign,
  Calendar,
  Percent,
  ArrowLeft,
  Loader2,
  CheckCircle,
  XCircle,
  Calculator,
  Clock,
} from "lucide-react";
import Link from "next/link";

interface Borrower {
  id: string;
  name: string;
  phone: string;
}

function AddDebtForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [fetchingBorrowers, setFetchingBorrowers] = useState(true);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    borrower_id: "",
    amount: "",
    interest_type: "no_interest" as
      | "no_interest"
      | "fixed"
      | "percentage"
      | "monthly_installment",
    interest_rate: "",
    due_date_type: "custom" as
      | "custom"
      | "3_months"
      | "6_months"
      | "custom_months",
    custom_months: "",
    monthly_interest_rate: "",
    due_date: "",
    notes: "",
  });

  // Calculate interest amount
  const calculateInterest = () => {
    if (formData.interest_type === "no_interest") {
      return 0;
    }

    const amount = parseFloat(formData.amount) || 0;
    const rate = parseFloat(formData.interest_rate) || 0;

    if (formData.interest_type === "fixed") {
      return rate;
    } else if (formData.interest_type === "percentage") {
      return (amount * rate) / 100;
    } else if (formData.interest_type === "monthly_installment") {
      const months = getNumberOfMonths();
      const monthlyRate = parseFloat(formData.monthly_interest_rate) || 0;
      return (amount * monthlyRate * months) / 100;
    } else {
      return 0;
    }
  };

  // Get number of months for installment loans
  const getNumberOfMonths = () => {
    if (formData.due_date_type === "custom_months") {
      return parseInt(formData.custom_months) || 0;
    } else if (formData.due_date_type === "3_months") {
      return 3;
    } else if (formData.due_date_type === "6_months") {
      return 6;
    }
    return 0;
  };

  // Calculate due date based on selection
  const calculateDueDate = () => {
    if (formData.due_date_type === "custom") {
      return formData.due_date;
    }

    const today = new Date();
    const months = getNumberOfMonths();
    const dueDate = new Date(today);
    dueDate.setMonth(dueDate.getMonth() + months);

    return dueDate.toISOString().split("T")[0];
  };

  // Calculate monthly payment for installment loans
  const calculateMonthlyPayment = () => {
    const totalAmount =
      (parseFloat(formData.amount) || 0) + calculateInterest();
    const months = getNumberOfMonths();
    return months > 0 ? totalAmount / months : 0;
  };

  const totalAmount = (parseFloat(formData.amount) || 0) + calculateInterest();

  useEffect(() => {
    fetchBorrowers();
  }, [user]);

  // Update due date when due_date_type changes
  useEffect(() => {
    if (formData.due_date_type !== "custom") {
      const calculatedDate = calculateDueDate();
      setFormData((prev) => ({
        ...prev,
        due_date: calculatedDate,
      }));
    }
  }, [formData.due_date_type, formData.custom_months]);

  const fetchBorrowers = async () => {
    if (!user) return;

    try {
      setFetchingBorrowers(true);
      const { data, error } = await supabase
        .from("borrowers")
        .select("id, name, phone")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      setBorrowers(data || []);
    } catch (error: any) {
      console.error("Error fetching borrowers:", error);
      setMessage({
        type: "error",
        text: "Failed to load borrowers. Please try again.",
      });
    } finally {
      setFetchingBorrowers(false);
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
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (!user) {
        throw new Error("User not authenticated");
      }

      if (!formData.borrower_id) {
        throw new Error("Please select a borrower");
      }

      const { data, error } = await supabase
        .from("debts")
        .insert({
          borrower_id: formData.borrower_id,
          amount: parseFloat(formData.amount),
          interest_type: formData.interest_type,
          interest_rate:
            formData.interest_type === "no_interest"
              ? 0
              : parseFloat(formData.interest_rate),
          due_date: calculateDueDate(),
          notes: formData.notes || null,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setMessage({
        type: "success",
        text: "Debt added successfully!",
      });

      // Redirect to debts list after a short delay
      setTimeout(() => {
        router.push("/debts");
      }, 1500);
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.message || "Failed to add debt. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm">
          <Link href="/debts">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Debts
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Add New Debt</h1>
          <p className="text-muted-foreground">
            Create a new debt entry for tracking payments and schedules
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Debt Information</span>
            </CardTitle>
            <CardDescription>
              Fill in the debt details. All fields are required except notes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Borrower Selection */}
              <div className="space-y-2">
                <label htmlFor="borrower_id" className="text-sm font-medium">
                  Borrower *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <select
                    id="borrower_id"
                    name="borrower_id"
                    value={formData.borrower_id}
                    onChange={handleInputChange}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-10 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    required
                    disabled={fetchingBorrowers}
                  >
                    <option value="">Select a borrower</option>
                    {borrowers.map((borrower) => (
                      <option key={borrower.id} value={borrower.id}>
                        {borrower.name} - {borrower.phone}
                      </option>
                    ))}
                  </select>
                </div>
                {fetchingBorrowers && (
                  <p className="text-xs text-muted-foreground">
                    Loading borrowers...
                  </p>
                )}
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <label htmlFor="amount" className="text-sm font-medium">
                  Principal Amount *
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    id="amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Enter principal amount"
                    value={formData.amount}
                    onChange={handleInputChange}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {/* Interest Type */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Interest Type *</label>
                <div className="space-y-3">
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="interest_type"
                      value="no_interest"
                      checked={formData.interest_type === "no_interest"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">No Interest</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="interest_type"
                      value="percentage"
                      checked={formData.interest_type === "percentage"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">Percentage (%)</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="interest_type"
                      value="fixed"
                      checked={formData.interest_type === "fixed"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">Fixed Amount</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="interest_type"
                      value="monthly_installment"
                      checked={formData.interest_type === "monthly_installment"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">
                      Monthly Installment Interest
                    </span>
                  </label>
                </div>
              </div>

              {/* Interest Rate - Only show if not no_interest and not monthly_installment */}
              {formData.interest_type !== "no_interest" &&
                formData.interest_type !== "monthly_installment" && (
                  <div className="space-y-2">
                    <label
                      htmlFor="interest_rate"
                      className="text-sm font-medium"
                    >
                      Interest Rate *
                    </label>
                    <div className="relative">
                      <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        id="interest_rate"
                        name="interest_rate"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder={
                          formData.interest_type === "percentage"
                            ? "Enter percentage (e.g., 5 for 5%)"
                            : "Enter fixed amount"
                        }
                        value={formData.interest_rate}
                        onChange={handleInputChange}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                )}

              {/* Monthly Interest Rate - Only show for monthly installment */}
              {formData.interest_type === "monthly_installment" && (
                <div className="space-y-2">
                  <label
                    htmlFor="monthly_interest_rate"
                    className="text-sm font-medium"
                  >
                    Monthly Interest Rate (%) *
                  </label>
                  <div className="relative">
                    <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      id="monthly_interest_rate"
                      name="monthly_interest_rate"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Enter monthly interest rate (e.g., 5 for 5%)"
                      value={formData.monthly_interest_rate}
                      onChange={handleInputChange}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Due Date Type */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Payment Term *</label>
                <div className="space-y-3">
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="due_date_type"
                      value="custom"
                      checked={formData.due_date_type === "custom"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">Custom Due Date</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="due_date_type"
                      value="3_months"
                      checked={formData.due_date_type === "3_months"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">3 Months</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="due_date_type"
                      value="6_months"
                      checked={formData.due_date_type === "6_months"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">6 Months</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="due_date_type"
                      value="custom_months"
                      checked={formData.due_date_type === "custom_months"}
                      onChange={handleInputChange}
                      className="rounded"
                    />
                    <span className="text-sm">Custom Months</span>
                  </label>
                </div>
              </div>

              {/* Custom Months - Only show if custom_months is selected */}
              {formData.due_date_type === "custom_months" && (
                <div className="space-y-2">
                  <label
                    htmlFor="custom_months"
                    className="text-sm font-medium"
                  >
                    Number of Months *
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      id="custom_months"
                      name="custom_months"
                      type="number"
                      min="1"
                      max="60"
                      placeholder="Enter number of months (1-60)"
                      value={formData.custom_months}
                      onChange={handleInputChange}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Due Date - Only show if custom */}
              {formData.due_date_type === "custom" && (
                <div className="space-y-2">
                  <label htmlFor="due_date" className="text-sm font-medium">
                    Due Date *
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      id="due_date"
                      name="due_date"
                      type="date"
                      value={formData.due_date}
                      onChange={handleInputChange}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <label htmlFor="notes" className="text-sm font-medium">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  placeholder="Add any additional notes about this debt"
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
                      Adding Debt...
                    </>
                  ) : (
                    "Add Debt"
                  )}
                </Button>
                <Button type="button" variant="outline">
                  <Link href="/debts">Cancel</Link>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Calculation Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calculator className="h-5 w-5" />
              <span>Calculation Preview</span>
            </CardTitle>
            <CardDescription>
              Review the debt calculation before submitting
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  Principal Amount:
                </span>
                <span className="font-medium">
                  {formData.amount
                    ? formatCurrency(parseFloat(formData.amount))
                    : "₱0.00"}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  Interest (
                  {formData.interest_type === "no_interest"
                    ? "No Interest"
                    : formData.interest_type === "percentage"
                    ? "Percentage"
                    : formData.interest_type === "fixed"
                    ? "Fixed"
                    : "Monthly Installment"}
                  ):
                </span>
                <span className="font-medium">
                  {formData.interest_type === "no_interest"
                    ? "₱0.00"
                    : formData.interest_type === "percentage" &&
                      formData.interest_rate
                    ? formatCurrency(calculateInterest())
                    : formData.interest_type === "monthly_installment" &&
                      formData.monthly_interest_rate
                    ? formatCurrency(calculateInterest())
                    : "₱0.00"}
                </span>
              </div>

              <div className="border-t pt-3">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Total Amount:</span>
                  <span className="font-bold text-lg">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Term Display */}
            <div className="pt-4 border-t">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  Payment Term:
                </span>
                <span className="font-medium">
                  {formData.due_date_type === "custom"
                    ? "Custom Date"
                    : formData.due_date_type === "3_months"
                    ? "3 Months"
                    : formData.due_date_type === "6_months"
                    ? "6 Months"
                    : formData.due_date_type === "custom_months"
                    ? `${formData.custom_months || 0} Months`
                    : "Custom"}
                </span>
              </div>

              {formData.due_date && (
                <div className="flex justify-between mt-2">
                  <span className="text-sm text-muted-foreground">
                    Due Date:
                  </span>
                  <span className="font-medium">
                    {new Date(formData.due_date).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>

            {/* Payment Schedule Preview */}
            {formData.due_date_type !== "custom" && formData.amount && (
              <div className="pt-4 border-t">
                <div className="space-y-2">
                  <span className="text-sm font-medium">Payment Schedule:</span>
                  <div className="text-sm text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Monthly Payment:</span>
                      <span className="font-medium">
                        {formatCurrency(calculateMonthlyPayment())}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Payments:</span>
                      <span className="font-medium">
                        {getNumberOfMonths()} months
                      </span>
                    </div>
                    {formData.interest_type === "monthly_installment" &&
                      formData.monthly_interest_rate && (
                        <div className="flex justify-between">
                          <span>Monthly Interest:</span>
                          <span className="font-medium">
                            {formatCurrency(
                              (parseFloat(formData.amount) *
                                parseFloat(formData.monthly_interest_rate)) /
                                100
                            )}
                          </span>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Helper function to format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(amount);
}

export default function AddDebtPage() {
  return (
    <ProtectedRoute>
      <AddDebtForm />
    </ProtectedRoute>
  );
}
