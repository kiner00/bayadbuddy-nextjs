"use client";

import { useState } from "react";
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
  testSupabaseConnection,
  testDatabaseTables,
} from "@/lib/test-connection";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

export default function TestConnection() {
  const [connectionStatus, setConnectionStatus] = useState<any>(null);
  const [tableStatus, setTableStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testConnection = async () => {
    setLoading(true);
    const result = await testSupabaseConnection();
    setConnectionStatus(result);
    setLoading(false);
  };

  const testTables = async () => {
    setLoading(true);
    const result = await testDatabaseTables();
    setTableStatus(result);
    setLoading(false);
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Supabase Connection Test
        </h1>
        <p className="text-muted-foreground">
          Test your Supabase connection and database setup
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Connection Test</CardTitle>
            <CardDescription>
              Test if your Supabase connection is working
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={testConnection}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                "Test Connection"
              )}
            </Button>

            {connectionStatus && (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  {connectionStatus.success ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500" />
                  )}
                  <Badge
                    variant={
                      connectionStatus.success ? "default" : "destructive"
                    }
                  >
                    {connectionStatus.success ? "Connected" : "Failed"}
                  </Badge>
                </div>
                {connectionStatus.error && (
                  <p className="text-sm text-red-600">
                    {connectionStatus.error}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Database Tables</CardTitle>
            <CardDescription>
              Check if all required tables exist
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={testTables} disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                "Test Tables"
              )}
            </Button>

            {tableStatus && (
              <div className="space-y-2">
                {Object.entries(tableStatus.results || {}).map(
                  ([table, result]: [string, any]) => (
                    <div
                      key={table}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm font-medium">{table}</span>
                      <Badge
                        variant={result.exists ? "default" : "destructive"}
                      >
                        {result.exists ? "Exists" : "Missing"}
                      </Badge>
                    </div>
                  )
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Next Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">If Connection Fails:</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Check your environment variables in .env.local</li>
                <li>• Verify your Supabase project URL and anon key</li>
                <li>• Make sure your Supabase project is active</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-2">If Tables Are Missing:</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Go to your Supabase SQL Editor</li>
                <li>• Run the supabase-setup.sql script</li>
                <li>• Check that all tables were created successfully</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
