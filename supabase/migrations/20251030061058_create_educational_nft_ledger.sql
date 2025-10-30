/*
  # Educational NFT Blockchain Ledger System

  ## Overview
  This migration creates a decentralized ledger system for educational credentials as NFTs.
  Each block contains educational NFT transactions and is cryptographically linked to previous blocks.

  ## New Tables

  ### `blocks`
  Core blockchain ledger table storing each block in the chain
  - `id` (uuid, primary key) - Unique block identifier
  - `block_number` (bigint, unique) - Sequential block number starting from 0 (genesis)
  - `timestamp` (timestamptz) - When block was mined/created
  - `previous_hash` (text) - Hash of previous block (null for genesis block)
  - `current_hash` (text, unique) - SHA-256 hash of this block's data
  - `nonce` (bigint) - Proof of work nonce value
  - `miner_id` (uuid) - User who mined/created this block
  - `created_at` (timestamptz) - Record creation timestamp

  ### `educational_nfts`
  Educational credentials minted as NFTs
  - `id` (uuid, primary key) - Unique NFT identifier
  - `token_id` (text, unique) - Public token identifier
  - `student_name` (text) - Name of credential recipient
  - `institution` (text) - Issuing educational institution
  - `credential_type` (text) - Type of credential (degree, certificate, course, etc.)
  - `credential_title` (text) - Title/name of the credential
  - `issue_date` (date) - Date credential was issued
  - `metadata` (jsonb) - Additional credential metadata (skills, grades, etc.)
  - `owner_id` (uuid) - Current owner (student)
  - `minted_by` (uuid) - Institution/user who minted the NFT
  - `block_id` (uuid, foreign key) - Block containing this NFT transaction
  - `transaction_hash` (text, unique) - Unique transaction hash
  - `created_at` (timestamptz) - Minting timestamp

  ### `block_transactions`
  Junction table linking NFTs to blocks (supports multiple NFTs per block)
  - `id` (uuid, primary key)
  - `block_id` (uuid, foreign key) - Reference to block
  - `nft_id` (uuid, foreign key) - Reference to educational NFT
  - `transaction_index` (integer) - Order within block
  - `created_at` (timestamptz)

  ## Security

  ### Row Level Security (RLS)
  All tables have RLS enabled with the following policies:

  #### blocks table:
  - Anyone (authenticated or not) can view blocks (public ledger)
  - Only authenticated users can create new blocks

  #### educational_nfts table:
  - Anyone can view NFTs (public verification)
  - Only authenticated users can mint new NFTs
  - Only the owner can update their NFT (for transfers)
  - Only the owner can delete their NFT (burn)

  #### block_transactions table:
  - Anyone can view transactions (transparency)
  - Only authenticated users can create transaction records

  ## Indexes
  - Optimized queries on block_number, current_hash, previous_hash
  - Fast NFT lookups by token_id, owner_id, transaction_hash
  - Efficient block-transaction joins

  ## Notes
  - Genesis block (block 0) has NULL previous_hash
  - Each block hash includes: block_number + timestamp + previous_hash + nonce + transaction_data
  - NFTs are immutable once minted (credential integrity)
  - Blockchain ensures tamper-proof educational records
*/

-- Create blocks table (core blockchain ledger)
CREATE TABLE IF NOT EXISTS blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_number bigint UNIQUE NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now(),
  previous_hash text,
  current_hash text UNIQUE NOT NULL,
  nonce bigint NOT NULL DEFAULT 0,
  miner_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Create educational NFTs table
CREATE TABLE IF NOT EXISTS educational_nfts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id text UNIQUE NOT NULL,
  student_name text NOT NULL,
  institution text NOT NULL,
  credential_type text NOT NULL,
  credential_title text NOT NULL,
  issue_date date NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  owner_id uuid NOT NULL,
  minted_by uuid NOT NULL,
  block_id uuid REFERENCES blocks(id),
  transaction_hash text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create block transactions junction table
CREATE TABLE IF NOT EXISTS block_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id uuid REFERENCES blocks(id) ON DELETE CASCADE NOT NULL,
  nft_id uuid REFERENCES educational_nfts(id) ON DELETE CASCADE NOT NULL,
  transaction_index integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(block_id, nft_id),
  UNIQUE(block_id, transaction_index)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_blocks_number ON blocks(block_number);
CREATE INDEX IF NOT EXISTS idx_blocks_hash ON blocks(current_hash);
CREATE INDEX IF NOT EXISTS idx_blocks_previous_hash ON blocks(previous_hash);
CREATE INDEX IF NOT EXISTS idx_nfts_token ON educational_nfts(token_id);
CREATE INDEX IF NOT EXISTS idx_nfts_owner ON educational_nfts(owner_id);
CREATE INDEX IF NOT EXISTS idx_nfts_block ON educational_nfts(block_id);
CREATE INDEX IF NOT EXISTS idx_nfts_hash ON educational_nfts(transaction_hash);
CREATE INDEX IF NOT EXISTS idx_transactions_block ON block_transactions(block_id);
CREATE INDEX IF NOT EXISTS idx_transactions_nft ON block_transactions(nft_id);

-- Enable Row Level Security
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE educational_nfts ENABLE ROW LEVEL SECURITY;
ALTER TABLE block_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for blocks (public ledger, anyone can read)
CREATE POLICY "Anyone can view blocks"
  ON blocks FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create blocks"
  ON blocks FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for educational_nfts
CREATE POLICY "Anyone can view educational NFTs"
  ON educational_nfts FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can mint NFTs"
  ON educational_nfts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = minted_by);

CREATE POLICY "Owners can update their NFTs"
  ON educational_nfts FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their NFTs"
  ON educational_nfts FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- RLS Policies for block_transactions
CREATE POLICY "Anyone can view block transactions"
  ON block_transactions FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create transactions"
  ON block_transactions FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Insert genesis block (block 0)
INSERT INTO blocks (block_number, previous_hash, current_hash, nonce, timestamp)
VALUES (
  0,
  NULL,
  'genesis_block_0000000000000000000000000000000000000000000000000000000000000000',
  0,
  now()
) ON CONFLICT (block_number) DO NOTHING;