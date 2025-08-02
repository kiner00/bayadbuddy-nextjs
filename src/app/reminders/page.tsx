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
import { Badge } from "@/components/ui/badge";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import {
  Bell,
  CheckCircle,
  Clock,
  AlertCircle,
  Calendar,
  User,
  DollarSign,
  Mail,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

interface PendingReminder {
  id: string;
  user_id: string;
  debt_id: string;
  reminder_type: "payment_due" | "overdue" | "custom";
  reminder_date: string;
  reminder_time: string;
  message: string | null;
  notification_method: "email" | "sms" | "both";
  is_sent: boolean;
  sent_at: string | null;
  debt_amount: number;
  debt_due_date: string;
  borrower_name: string;
  borrower_phone: string;
}

function RemindersContent() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<PendingReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReminders();
  }, [user]);

  const fetchReminders = async () => {
    if (!user) return;
    try {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from("pending_reminders")
        .select("*")
        .eq("user_id", user.id)
        .order("reminder_date", { ascending: true });

      if (error) throw error;
      setReminders(data || []);
    } catch (error: any) {
      setError(error.message || "Failed to fetch reminders");
      console.error("Error fetching reminders:", error);
    } finally {
      setLoading(false);
    }
  };

  const markAsSent = async (reminderId: string) => {
    try {
      setProcessing(reminderId);
      const { error } = await supabase.rpc("mark_reminder_sent", {
        reminder_id: reminderId,
      });

      if (error) throw error;

      // Update local state
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
    } catch (error: any) {
      console.error("Error marking reminder as sent:", error);
      setError("Failed to mark reminder as sent");
    } finally {
      setProcessing(null);
    }
  };

  const getReminderTypeBadge = (type: string) => {
    switch (type) {
      case "payment_due":
        return <Badge variant="secondary">Payment Due</Badge>;
      case "overdue":
        return <Badge variant="destructive">Overdue</Badge>;
      case "custom":
        return <Badge variant="outline">Custom</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  const getNotificationMethodIcon = (method: string) => {
    switch (method) {
      case "email":
        return <Mail className="h-4 w-4" />;
      case "sms":
        return <MessageSquare className="h-4 w-4" />;
      case "both":
        return (
          <div className="flex space-x-1">
            <Mail className="h-3 w-3" />
            <MessageSquare className="h-3 w-3" />
          </div>
        );
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getNotificationMethodText = (method: string) => {
    switch (method) {
      case "email":
        return "Email";
      case "sms":
        return "SMS";
      case "both":
        return "Email & SMS";
      default:
        return method;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading reminders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Bell className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reminders</h1>
          <p className="text-muted-foreground">
            Manage your payment reminders and notifications
          </p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <span className="text-red-800">{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Reminders
            </CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reminders.length}</div>
            <p className="text-xs text-muted-foreground">Awaiting action</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payment Due</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {
                reminders.filter((r) => r.reminder_type === "payment_due")
                  .length
              }
            </div>
            <p className="text-xs text-muted-foreground">Upcoming payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {reminders.filter((r) => r.reminder_type === "overdue").length}
            </div>
            <p className="text-xs text-muted-foreground">Past due payments</p>
          </CardContent>
        </Card>
      </div>

      {/* Reminders List */}
      {reminders.length > 0 ? (
        <div className="space-y-4">
          {reminders.map((reminder) => (
            <Card
              key={reminder.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="font-semibold text-lg">
                            {reminder.borrower_name}
                          </h3>
                          {getReminderTypeBadge(reminder.reminder_type)}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <DollarSign className="h-4 w-4" />
                              <span>
                                Amount: {formatCurrency(reminder.debt_amount)}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Calendar className="h-4 w-4" />
                              <span>
                                Due: {formatDate(reminder.debt_due_date)}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <User className="h-4 w-4" />
                              <span>Phone: {reminder.borrower_phone}</span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Clock className="h-4 w-4" />
                              <span>
                                Reminder: {formatDate(reminder.reminder_date)}{" "}
                                at {reminder.reminder_time}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              {getNotificationMethodIcon(
                                reminder.notification_method
                              )}
                              <span>
                                {getNotificationMethodText(
                                  reminder.notification_method
                                )}
                              </span>
                            </div>
                            {reminder.message && (
                              <div className="text-sm">
                                <span className="font-medium">Message: </span>
                                {reminder.message}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => markAsSent(reminder.id)}
                      disabled={processing === reminder.id}
                    >
                      {processing === reminder.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle className="h-4 w-4" />
                      )}
                      <span className="ml-2">Mark Sent</span>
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
            <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No pending reminders</h3>
            <p className="text-muted-foreground mb-4">
              All your reminders are up to date. New reminders will appear here
              when debts are due or overdue.
            </p>
            <div className="text-sm text-muted-foreground">
              <p>Reminders are automatically created when:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>You create a new debt (payment due reminders)</li>
                <li>A debt becomes overdue (overdue reminders)</li>
                <li>You configure reminder settings in Settings</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function RemindersPage() {
  return (
    <ProtectedRoute>
      <RemindersContent />
    </ProtectedRoute>
  );
}
