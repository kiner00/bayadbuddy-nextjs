"use client";
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { Bell, Mail, MessageSquare, Clock, Save, CheckCircle, XCircle, Settings, AlertCircle } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

interface ReminderSettings {
  id: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  payment_due_reminder_days: number;
  overdue_reminder_days: number;
  reminder_time: string;
  updated_at: string;
}

function SettingsContent() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [settings, setSettings] = useState<ReminderSettings>({
    id: "",
    email_notifications: true,
    sms_notifications: false,
    payment_due_reminder_days: 3,
    overdue_reminder_days: 1,
    reminder_time: "09:00",
    updated_at: "",
  });

  useEffect(() => {
    fetchSettings();
  }, [user]);

  const fetchSettings = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("reminder_settings")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 is "not found" error, which is expected for new users
        throw error;
      }

      if (data) {
        setSettings({
          id: data.id,
          email_notifications: data.email_notifications,
          sms_notifications: data.sms_notifications,
          payment_due_reminder_days: data.payment_due_reminder_days,
          overdue_reminder_days: data.overdue_reminder_days,
          reminder_time: data.reminder_time,
          updated_at: data.updated_at,
        });
      }
    } catch (error: any) {
      console.error("Error fetching settings:", error);
      setMessage({
        type: "error",
        text: "Failed to load settings. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      if (!user) throw new Error("User not authenticated");

      const settingsData = {
        user_id: user.id,
        email_notifications: settings.email_notifications,
        sms_notifications: settings.sms_notifications,
        payment_due_reminder_days: parseInt(settings.payment_due_reminder_days.toString()),
        overdue_reminder_days: parseInt(settings.overdue_reminder_days.toString()),
        reminder_time: settings.reminder_time,
      };

      let result;
      if (settings.id) {
        // Update existing settings
        result = await supabase
          .from("reminder_settings")
          .update(settingsData)
          .eq("id", settings.id)
          .select()
          .single();
      } else {
        // Create new settings
        result = await supabase
          .from("reminder_settings")
          .insert(settingsData)
          .select()
          .single();
      }

      if (result.error) throw result.error;

      setSettings((prev) => ({
        ...prev,
        id: result.data.id,
        updated_at: result.data.updated_at,
      }));

      setMessage({
        type: "success",
        text: "Settings saved successfully!",
      });

      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.message || "Failed to save settings. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Settings className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Configure your notification preferences and reminder settings
          </p>
        </div>
      </div>

      {/* Message */}
      {message && (
        <Card className={message.type === "success" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              {message.type === "success" ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" />
              )}
              <span className={message.type === "success" ? "text-green-800" : "text-red-800"}>
                {message.text}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Settings Form */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Notification Methods */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="h-5 w-5" />
                <span>Notification Methods</span>
              </CardTitle>
              <CardDescription>
                Choose how you want to receive reminders
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    name="email_notifications"
                    checked={settings.email_notifications}
                    onChange={handleInputChange}
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <div className="flex items-center space-x-2">
                    <Mail className="h-4 w-4" />
                    <span className="text-sm font-medium">Email Notifications</span>
                  </div>
                </label>

                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    name="sms_notifications"
                    checked={settings.sms_notifications}
                    onChange={handleInputChange}
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="h-4 w-4" />
                    <span className="text-sm font-medium">SMS Notifications</span>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center space-x-2 mb-2">
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Note</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  SMS notifications require additional setup with a service like Twilio.
                  Email notifications work immediately with your Supabase account.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Reminder Timing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="h-5 w-5" />
                <span>Reminder Timing</span>
              </CardTitle>
              <CardDescription>
                Configure when and how often you receive reminders
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label htmlFor="payment_due_reminder_days" className="text-sm font-medium">
                    Payment Due Reminder (days before)
                  </label>
                  <Input
                    id="payment_due_reminder_days"
                    name="payment_due_reminder_days"
                    type="number"
                    min="0"
                    max="30"
                    value={settings.payment_due_reminder_days}
                    onChange={handleInputChange}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    How many days before the due date to send a reminder
                  </p>
                </div>

                <div>
                  <label htmlFor="overdue_reminder_days" className="text-sm font-medium">
                    Overdue Reminder (days after)
                  </label>
                  <Input
                    id="overdue_reminder_days"
                    name="overdue_reminder_days"
                    type="number"
                    min="0"
                    max="30"
                    value={settings.overdue_reminder_days}
                    onChange={handleInputChange}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    How many days after the due date to send overdue reminders
                  </p>
                </div>

                <div>
                  <label htmlFor="reminder_time" className="text-sm font-medium">
                    Reminder Time
                  </label>
                  <Input
                    id="reminder_time"
                    name="reminder_time"
                    type="time"
                    value={settings.reminder_time}
                    onChange={handleInputChange}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Time of day to send reminders
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Save Button */}
        <div className="mt-8">
          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Current Settings Summary */}
      {settings.id && (
        <Card>
          <CardHeader>
            <CardTitle>Current Settings</CardTitle>
            <CardDescription>
              Your current reminder configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Email Notifications:</span>
                  <Badge variant={settings.email_notifications ? "default" : "secondary"}>
                    {settings.email_notifications ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">SMS Notifications:</span>
                  <Badge variant={settings.sms_notifications ? "default" : "secondary"}>
                    {settings.sms_notifications ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Payment Due Reminder:</span>
                  <span className="text-sm font-medium">{settings.payment_due_reminder_days} days before</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Overdue Reminder:</span>
                  <span className="text-sm font-medium">{settings.overdue_reminder_days} days after</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Reminder Time:</span>
                  <span className="text-sm font-medium">{settings.reminder_time}</span>
                </div>
              </div>
            </div>
            {settings.updated_at && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-muted-foreground">
                  Last updated: {formatDateTime(settings.updated_at)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
} 