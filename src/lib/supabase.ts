import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://cbvbgoafqgvnmaasevnp.supabase.co';
const supabaseAnonKey = 'sb_publishable_GY__KdLPXdwNnyS7hlMMXQ_s2uFParW';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
