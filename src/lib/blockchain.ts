import { supabase, Block, EducationalNFT } from './supabase';

export class BlockchainService {
  static async sha256(message: string): Promise<string> {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
  }

  static async getLatestBlock(): Promise<Block | null> {
    const { data, error } = await supabase
      .from('blocks')
      .select('*')
      .order('block_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  static async getAllBlocks(): Promise<Block[]> {
    const { data, error } = await supabase
      .from('blocks')
      .select('*')
      .order('block_number', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  static async getBlockByNumber(blockNumber: number): Promise<Block | null> {
    const { data, error } = await supabase
      .from('blocks')
      .select('*')
      .eq('block_number', blockNumber)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  static async calculateBlockHash(
    blockNumber: number,
    timestamp: string,
    previousHash: string | null,
    nonce: number,
    transactionData: string
  ): Promise<string> {
    const blockData = `${blockNumber}${timestamp}${previousHash || ''}${nonce}${transactionData}`;
    return await this.sha256(blockData);
  }

  static async mineBlock(
    previousHash: string | null,
    blockNumber: number,
    transactionData: string,
    difficulty: number = 2
  ): Promise<{ hash: string; nonce: number }> {
    const prefix = '0'.repeat(difficulty);
    let nonce = 0;
    let hash = '';
    const timestamp = new Date().toISOString();

    while (!hash.startsWith(prefix)) {
      hash = await this.calculateBlockHash(blockNumber, timestamp, previousHash, nonce, transactionData);
      nonce++;

      if (nonce > 1000000) {
        throw new Error('Mining timeout');
      }
    }

    return { hash, nonce: nonce - 1 };
  }

  static async createBlock(nfts: EducationalNFT[], minerId: string): Promise<Block> {
    const latestBlock = await this.getLatestBlock();
    const blockNumber = latestBlock ? latestBlock.block_number + 1 : 1;
    const previousHash = latestBlock ? latestBlock.current_hash : null;

    const transactionData = nfts.map(nft => nft.transaction_hash).join('');
    const { hash, nonce } = await this.mineBlock(previousHash, blockNumber, transactionData);

    const { data: block, error } = await supabase
      .from('blocks')
      .insert({
        block_number: blockNumber,
        previous_hash: previousHash,
        current_hash: hash,
        nonce: nonce,
        miner_id: minerId,
        timestamp: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    for (let i = 0; i < nfts.length; i++) {
      await supabase
        .from('block_transactions')
        .insert({
          block_id: block.id,
          nft_id: nfts[i].id,
          transaction_index: i
        });

      await supabase
        .from('educational_nfts')
        .update({ block_id: block.id })
        .eq('id', nfts[i].id);
    }

    return block;
  }

  static async verifyBlockchain(): Promise<{ valid: boolean; invalidBlock?: number }> {
    const blocks = await this.getAllBlocks();

    for (let i = 1; i < blocks.length; i++) {
      const currentBlock = blocks[i];
      const previousBlock = blocks[i - 1];

      if (currentBlock.previous_hash !== previousBlock.current_hash) {
        return { valid: false, invalidBlock: currentBlock.block_number };
      }

      const { data: transactions } = await supabase
        .from('block_transactions')
        .select('nft_id')
        .eq('block_id', currentBlock.id)
        .order('transaction_index');

      const transactionHashes = await Promise.all(
        (transactions || []).map(async (t) => {
          const { data: nft } = await supabase
            .from('educational_nfts')
            .select('transaction_hash')
            .eq('id', t.nft_id)
            .single();
          return nft?.transaction_hash || '';
        })
      );

      const transactionData = transactionHashes.join('');
      const calculatedHash = await this.calculateBlockHash(
        currentBlock.block_number,
        currentBlock.timestamp,
        currentBlock.previous_hash,
        currentBlock.nonce,
        transactionData
      );

      if (calculatedHash !== currentBlock.current_hash) {
        return { valid: false, invalidBlock: currentBlock.block_number };
      }
    }

    return { valid: true };
  }

  static async getNFTsByBlock(blockId: string): Promise<EducationalNFT[]> {
    const { data, error } = await supabase
      .from('block_transactions')
      .select('nft_id, educational_nfts(*)')
      .eq('block_id', blockId)
      .order('transaction_index');

    if (error) throw error;
    return data?.map((t: any) => t.educational_nfts) || [];
  }
}
