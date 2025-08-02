"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Wallet,
  Users,
  FileText,
  Bell,
  BarChart3,
  Shield,
  Smartphone,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

export default function Home() {
  const { user } = useAuth();

  const features = [
    {
      icon: Users,
      title: "Borrower Management",
      description:
        "Add and organize borrowers with contact details and profile notes.",
    },
    {
      icon: FileText,
      title: "Debt Tracking",
      description:
        "Create, view, and update debts with amount, due date, and interest tracking.",
    },
    {
      icon: Bell,
      title: "Smart Reminders",
      description:
        "Get notified via SMS or email for upcoming or overdue payments.",
    },
    {
      icon: BarChart3,
      title: "Dashboard & Reports",
      description:
        "Gain insight into payment status, total collections, and overdue debts.",
    },
    {
      icon: Shield,
      title: "Secure Login",
      description: "Built with Supabase Auth for secure session management.",
    },
    {
      icon: Smartphone,
      title: "Mobile-Responsive",
      description:
        "Optimized for both desktop and mobile use, perfect for field agents.",
    },
  ];

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="secondary" className="text-sm">
            💸 Smart Debt Management
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Your Smart Debt Tracker and
            <span className="text-primary"> Payment Reminder</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Bayad Buddy helps individuals and small lending businesses manage
            debts, borrowers, and payment reminders effortlessly with real-time
            updates and secure authentication.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          {user ? (
            <Button size="lg" asChild>
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button size="lg" asChild>
                <Link href="/register">Get Started</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
            </>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="space-y-8">
        <div className="text-center space-y-4">
          <h2 className="text-3xl font-bold tracking-tight">Key Features</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Everything you need to manage your lending business efficiently
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <feature.icon className="h-6 w-6 text-primary" />
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="text-center space-y-8 bg-muted/50 rounded-lg p-8">
        <div className="space-y-4">
          <h2 className="text-3xl font-bold tracking-tight">
            Ready to streamline your debt management?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Join thousands of users who trust Bayad Buddy for their lending
            needs.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          {user ? (
            <Button size="lg" asChild>
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button size="lg" asChild>
                <Link href="/register">Start Free Trial</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
