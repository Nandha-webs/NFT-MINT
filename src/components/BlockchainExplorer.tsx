import { useState, useEffect } from 'react';
import { Blocks, CheckCircle, XCircle, Loader2, Search, Package } from 'lucide-react';
import { BlockchainService } from '../lib/blockchain';
import { Block, EducationalNFT } from '../lib/supabase';

export default function BlockchainExplorer() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [selectedBlock, setSelectedBlock] = useState<Block | null>(null);
  const [blockNFTs, setBlockNFTs] = useState<EducationalNFT[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{ valid: boolean; invalidBlock?: number } | null>(null);

  useEffect(() => {
    loadBlocks();
  }, []);

  const loadBlocks = async () => {
    try {
      setLoading(true);
      const data = await BlockchainService.getAllBlocks();
      setBlocks(data);
    } catch (error) {
      console.error('Failed to load blocks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBlockClick = async (block: Block) => {
    setSelectedBlock(block);
    try {
      const nfts = await BlockchainService.getNFTsByBlock(block.id);
      setBlockNFTs(nfts);
    } catch (error) {
      console.error('Failed to load block NFTs:', error);
    }
  };

  const verifyChain = async () => {
    setVerifying(true);
    try {
      const result = await BlockchainService.verifyBlockchain();
      setVerificationResult(result);
    } catch (error) {
      console.error('Verification failed:', error);
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-50 rounded-lg">
              <Blocks className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Blockchain Explorer</h2>
              <p className="text-sm text-gray-600">View and verify the educational credential ledger</p>
            </div>
          </div>

          <button
            onClick={verifyChain}
            disabled={verifying}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Verify Chain
              </>
            )}
          </button>
        </div>

        {verificationResult && (
          <div className={`mb-6 p-4 rounded-lg border ${
            verificationResult.valid
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-center gap-2">
              {verificationResult.valid ? (
                <>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="font-medium text-green-900">Blockchain verified successfully!</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-red-600" />
                  <span className="font-medium text-red-900">
                    Blockchain verification failed at block {verificationResult.invalidBlock}
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Total Blocks</p>
            <p className="text-2xl font-bold text-gray-900">{blocks.length}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Latest Block</p>
            <p className="text-2xl font-bold text-gray-900">
              #{blocks.length > 0 ? blocks[blocks.length - 1].block_number : 0}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Chain Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <p className="text-lg font-semibold text-gray-900">Active</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {blocks.map((block, index) => (
            <div
              key={block.id}
              onClick={() => handleBlockClick(block)}
              className={`p-4 border rounded-lg cursor-pointer transition-all ${
                selectedBlock?.id === block.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="w-4 h-4 text-gray-600" />
                    <span className="font-semibold text-gray-900">Block #{block.block_number}</span>
                    {block.block_number === 0 && (
                      <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                        Genesis
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <div>
                      <span className="text-gray-600">Hash:</span>
                      <span className="ml-2 font-mono text-xs text-gray-900">
                        {block.current_hash.slice(0, 16)}...
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Nonce:</span>
                      <span className="ml-2 text-gray-900">{block.nonce}</span>
                    </div>
                    {index > 0 && (
                      <div className="col-span-2">
                        <span className="text-gray-600">Previous:</span>
                        <span className="ml-2 font-mono text-xs text-gray-900">
                          {block.previous_hash?.slice(0, 16)}...
                        </span>
                      </div>
                    )}
                    <div className="col-span-2">
                      <span className="text-gray-600">Timestamp:</span>
                      <span className="ml-2 text-gray-900">
                        {new Date(block.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedBlock && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Block #{selectedBlock.block_number} Transactions
          </h3>

          {blockNFTs.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No transactions in this block</p>
          ) : (
            <div className="space-y-3">
              {blockNFTs.map((nft) => (
                <div key={nft.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold text-gray-900">{nft.credential_title}</h4>
                      <p className="text-sm text-gray-600">{nft.student_name}</p>
                    </div>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                      {nft.credential_type}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600">Institution:</span>
                      <span className="ml-2 text-gray-900">{nft.institution}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Issue Date:</span>
                      <span className="ml-2 text-gray-900">
                        {new Date(nft.issue_date).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-600">Token ID:</span>
                      <span className="ml-2 font-mono text-xs text-gray-900">{nft.token_id}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
