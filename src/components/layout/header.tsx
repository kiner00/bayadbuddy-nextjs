"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Wallet, Menu, X, LogOut, User, Settings } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, signOut, loading } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/";
  };

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <Wallet className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold">Bayad Buddy</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link
              href="/dashboard"
              className="text-sm font-medium hover:text-primary"
            >
              Dashboard
            </Link>
            <Link
              href="/borrowers"
              className="text-sm font-medium hover:text-primary"
            >
              Borrowers
            </Link>
            <Link
              href="/debts"
              className="text-sm font-medium hover:text-primary"
            >
              Debts
            </Link>
            <Link
              href="/payments"
              className="text-sm font-medium hover:text-primary"
            >
              Payments
            </Link>
            <Link
              href="/reminders"
              className="text-sm font-medium hover:text-primary"
            >
              Reminders
            </Link>
            <Link
              href="/settings"
              className="text-sm font-medium hover:text-primary"
            >
              Settings
            </Link>

            {loading ? (
              <div className="w-20 h-8 bg-muted animate-pulse rounded" />
            ) : user ? (
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {user.email}
                  </span>
                </div>
                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/register">Sign Up</Link>
                </Button>
              </div>
            )}
          </nav>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="space-y-1 pb-3 pt-2">
              <Link
                href="/dashboard"
                className="block px-3 py-2 text-base font-medium hover:text-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                href="/borrowers"
                className="block px-3 py-2 text-base font-medium hover:text-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                Borrowers
              </Link>
              <Link
                href="/debts"
                className="block px-3 py-2 text-base font-medium hover:text-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                Debts
              </Link>
              <Link
                href="/payments"
                className="block px-3 py-2 text-base font-medium hover:text-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                Payments
              </Link>
              <Link
                href="/reminders"
                className="block px-3 py-2 text-base font-medium hover:text-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                Reminders
              </Link>
              <Link
                href="/settings"
                className="block px-3 py-2 text-base font-medium hover:text-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                Settings
              </Link>

              {loading ? (
                <div className="px-3 py-2">
                  <div className="w-full h-8 bg-muted animate-pulse rounded" />
                </div>
              ) : user ? (
                <div className="px-3 py-2 space-y-2">
                  <div className="flex items-center space-x-2 px-3 py-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {user.email}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={handleSignOut}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              ) : (
                <div className="px-3 py-2 space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    asChild
                  >
                    <Link href="/login">Sign In</Link>
                  </Button>
                  <Button size="sm" className="w-full" asChild>
                    <Link href="/register">Sign Up</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
