// test-connection.js
import { createClient } from '@supabase/supabase-js';

// Replace with your values from the Supabase Dashboard -> Project Settings -> API
const supabaseUrl = 'YOUR_SUPABASE_URL';
const supabaseAnonKey = 'YOUR_SUPABASE_ANON_KEY';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testConnection() {
  console.log('Testing connection to Supabase...');

  // Attempt to fetch the first row from a table, e.g., 'your_table_name'
  // Replace 'your_table_name' with an actual table name in your database
  const { data, error } = await supabase
    .from('your_table_name')
    .select('*')
    .limit(1);

  if (error) {
    console.error('Connection or query failed:', error.message);
    // Common errors:
    // - "Invalid API key": Your anon key is wrong.
    // - "relation 'your_table_name' does not exist": The table name is incorrect.
    // - "Could not find the requested table": Similar to above.
    return;
  }

  console.log('Connection successful!');
  console.log('Data received:', data);
}

testConnection();