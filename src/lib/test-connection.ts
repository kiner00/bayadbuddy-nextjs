import { supabase } from "./supabase";

export async function testSupabaseConnection() {
  try {
    // Test basic connection
    const { data, error } = await supabase
      .from("borrowers")
      .select("count")
      .limit(1);

    if (error) {
      console.error("Supabase connection error:", error);
      return { success: false, error: error.message };
    }

    console.log("✅ Supabase connection successful!");
    return { success: true, data };
  } catch (error) {
    console.error("Connection test failed:", error);
    return { success: false, error: "Connection failed" };
  }
}

export async function testDatabaseTables() {
  try {
    // Test if tables exist by trying to select from them
    const tables = ["borrowers", "debts", "payments", "reminders"];
    const results = {};

    for (const table of tables) {
      const { data, error } = await supabase.from(table).select("*").limit(1);
      results[table] = { exists: !error, error: error?.message };
    }

    return { success: true, results };
  } catch (error) {
    console.error("Table test failed:", error);
    return { success: false, error: "Table test failed" };
  }
}
