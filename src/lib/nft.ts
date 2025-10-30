import { supabase, EducationalNFT } from './supabase';
import { BlockchainService } from './blockchain';

export interface NFTMetadata {
  description?: string;
  skills?: string[];
  grade?: string;
  credits?: number;
  [key: string]: any;
}

export interface MintNFTParams {
  studentName: string;
  institution: string;
  credentialType: string;
  credentialTitle: string;
  issueDate: string;
  metadata?: NFTMetadata;
  ownerId: string;
  mintedBy: string;
}

export class NFTService {
  static generateTokenId(): string {
    return `EDU-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`.toUpperCase();
  }

  static async generateTransactionHash(nftData: MintNFTParams): Promise<string> {
    const data = JSON.stringify({
      ...nftData,
      timestamp: Date.now()
    });
    return await BlockchainService.sha256(data);
  }

  static async mintNFT(params: MintNFTParams): Promise<EducationalNFT> {
    const tokenId = this.generateTokenId();
    const transactionHash = await this.generateTransactionHash(params);

    const { data: nft, error } = await supabase
      .from('educational_nfts')
      .insert({
        token_id: tokenId,
        student_name: params.studentName,
        institution: params.institution,
        credential_type: params.credentialType,
        credential_title: params.credentialTitle,
        issue_date: params.issueDate,
        metadata: params.metadata || {},
        owner_id: params.ownerId,
        minted_by: params.mintedBy,
        transaction_hash: transactionHash,
        block_id: null
      })
      .select()
      .single();

    if (error) throw error;
    return nft;
  }

  static async getAllNFTs(): Promise<EducationalNFT[]> {
    const { data, error } = await supabase
      .from('educational_nfts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async getNFTsByOwner(ownerId: string): Promise<EducationalNFT[]> {
    const { data, error } = await supabase
      .from('educational_nfts')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async getNFTByTokenId(tokenId: string): Promise<EducationalNFT | null> {
    const { data, error } = await supabase
      .from('educational_nfts')
      .select('*')
      .eq('token_id', tokenId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  static async getPendingNFTs(): Promise<EducationalNFT[]> {
    const { data, error } = await supabase
      .from('educational_nfts')
      .select('*')
      .is('block_id', null)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  static async verifyNFT(tokenId: string): Promise<{
    exists: boolean;
    nft?: EducationalNFT;
    onChain: boolean;
    blockNumber?: number;
  }> {
    const nft = await this.getNFTByTokenId(tokenId);

    if (!nft) {
      return { exists: false, onChain: false };
    }

    if (!nft.block_id) {
      return { exists: true, nft, onChain: false };
    }

    const { data: block } = await supabase
      .from('blocks')
      .select('block_number')
      .eq('id', nft.block_id)
      .single();

    return {
      exists: true,
      nft,
      onChain: true,
      blockNumber: block?.block_number
    };
  }
}
