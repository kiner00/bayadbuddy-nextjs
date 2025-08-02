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
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  MoreHorizontal,
  Edit,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

interface Borrower {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  total_debts?: number;
  active_debts?: number;
}

function BorrowersContent() {
  const { user } = useAuth();
  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBorrowers();
  }, [user]);

  const fetchBorrowers = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch borrowers with debt summary
      const { data, error } = await supabase
        .from("borrowers")
        .select(
          `
          *,
          debts:debts(
            amount,
            status
          )
        `
        )
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Process the data to calculate totals
      const processedBorrowers =
        data?.map((borrower) => {
          const activeDebts =
            borrower.debts?.filter(
              (debt: any) =>
                debt.status === "active" || debt.status === "overdue"
            ) || [];

          const totalDebts =
            borrower.debts?.reduce(
              (sum: number, debt: any) => sum + (debt.amount || 0),
              0
            ) || 0;

          return {
            ...borrower,
            total_debts: totalDebts,
            active_debts: activeDebts.length,
          };
        }) || [];

      setBorrowers(processedBorrowers);
    } catch (error: any) {
      setError(error.message || "Failed to fetch borrowers");
      console.error("Error fetching borrowers:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredBorrowers = borrowers.filter(
    (borrower) =>
      borrower.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      borrower.phone.includes(searchTerm) ||
      (borrower.email &&
        borrower.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleDeleteBorrower = async (borrowerId: string) => {
    if (!confirm("Are you sure you want to delete this borrower?")) return;

    try {
      const { error } = await supabase
        .from("borrowers")
        .update({ is_active: false })
        .eq("id", borrowerId)
        .eq("user_id", user?.id);

      if (error) throw error;

      // Refresh the list
      fetchBorrowers();
    } catch (error: any) {
      console.error("Error deleting borrower:", error);
      alert("Failed to delete borrower");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading borrowers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Borrowers</h1>
          <p className="text-muted-foreground">
            Manage your borrower information and contact details
          </p>
        </div>
        <Button asChild>
          <Link href="/borrowers/new">
            <Plus className="w-4 h-4 mr-2" />
            Add Borrower
          </Link>
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Search Borrowers</CardTitle>
          <CardDescription>
            Find borrowers by name, phone, or email
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search borrowers..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <Button variant="outline">Filter</Button>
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

      {/* Borrowers List */}
      {filteredBorrowers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBorrowers.map((borrower) => (
            <Card
              key={borrower.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{borrower.name}</CardTitle>
                    <div className="flex items-center space-x-2 mt-2">
                      <Badge variant="secondary">
                        {borrower.active_debts || 0} active debts
                      </Badge>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{borrower.phone}</span>
                  </div>
                  {borrower.email && (
                    <div className="flex items-center space-x-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{borrower.email}</span>
                    </div>
                  )}
                  {borrower.address && (
                    <div className="flex items-center space-x-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{borrower.address}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Total Debts:
                    </span>
                    <span className="font-medium">
                      {formatCurrency(borrower.total_debts || 0)}
                    </span>
                  </div>
                </div>

                {borrower.notes && (
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground">
                      {borrower.notes}
                    </p>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    View Debts
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Empty State */
        <Card className="text-center py-12">
          <CardContent>
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchTerm ? "No borrowers found" : "No borrowers yet"}
            </h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm
                ? "Try adjusting your search terms"
                : "Start by adding your first borrower to track their debts and payments."}
            </p>
            {!searchTerm && (
              <Button asChild>
                <Link href="/borrowers/new">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Borrower
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function BorrowersPage() {
  return (
    <ProtectedRoute>
      <BorrowersContent />
    </ProtectedRoute>
  );
}
