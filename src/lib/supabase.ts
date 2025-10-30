import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Block {
  id: string;
  block_number: number;
  timestamp: string;
  previous_hash: string | null;
  current_hash: string;
  nonce: number;
  miner_id: string | null;
  created_at: string;
}

export interface EducationalNFT {
  id: string;
  token_id: string;
  student_name: string;
  institution: string;
  credential_type: string;
  credential_title: string;
  issue_date: string;
  metadata: Record<string, any>;
  owner_id: string;
  minted_by: string;
  block_id: string | null;
  transaction_hash: string;
  created_at: string;
}

export interface BlockTransaction {
  id: string;
  block_id: string;
  nft_id: string;
  transaction_index: number;
  created_at: string;
}
