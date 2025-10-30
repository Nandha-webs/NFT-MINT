import { useState, useEffect } from 'react';
import { Cpu, Loader2, AlertCircle } from 'lucide-react';
import { BlockchainService } from '../lib/blockchain';
import { NFTService } from '../lib/nft';
import { EducationalNFT } from '../lib/supabase';
import { supabase } from '../lib/supabase';

export default function MineBlock({ onMined }: { onMined?: () => void }) {
  const [pendingNFTs, setPendingNFTs] = useState<EducationalNFT[]>([]);
  const [mining, setMining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPendingNFTs();
  }, []);

  const loadPendingNFTs = async () => {
    try {
      setLoading(true);
      const nfts = await NFTService.getPendingNFTs();
      setPendingNFTs(nfts);
    } catch (error) {
      console.error('Failed to load pending NFTs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMine = async () => {
    if (pendingNFTs.length === 0) {
      setError('No pending NFTs to mine');
      return;
    }

    setMining(true);
    setError(null);
    setSuccess(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('You must be signed in to mine blocks');
      }

      const block = await BlockchainService.createBlock(pendingNFTs, user.id);

      setSuccess(
        `Successfully mined block #${block.block_number} with ${pendingNFTs.length} transaction(s)!`
      );

      await loadPendingNFTs();

      if (onMined) onMined();
    } catch (err: any) {
      setError(err.message || 'Failed to mine block');
    } finally {
      setMining(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-purple-50 rounded-lg">
          <Cpu className="w-6 h-6 text-purple-600" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Mine Block</h2>
          <p className="text-sm text-gray-600">Add pending NFTs to the blockchain</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-600">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          Loading pending transactions...
        </div>
      ) : (
        <>
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Pending Transactions</span>
              <span className="text-2xl font-bold text-gray-900">{pendingNFTs.length}</span>
            </div>
            {pendingNFTs.length > 0 && (
              <div className="mt-3 space-y-2">
                {pendingNFTs.slice(0, 3).map((nft) => (
                  <div key={nft.id} className="text-xs text-gray-600 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full" />
                    <span className="font-mono">{nft.token_id}</span>
                    <span>-</span>
                    <span>{nft.credential_title}</span>
                  </div>
                ))}
                {pendingNFTs.length > 3 && (
                  <div className="text-xs text-gray-500 pl-3.5">
                    + {pendingNFTs.length - 3} more
                  </div>
                )}
              </div>
            )}
          </div>

          {pendingNFTs.length === 0 ? (
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-900">No pending transactions</p>
                  <p className="text-sm text-blue-700 mt-1">
                    Mint some NFTs first, then come back here to add them to the blockchain.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-900">Ready to mine</p>
                  <p className="text-sm text-yellow-700 mt-1">
                    Mining will add all pending NFT transactions to a new block on the blockchain.
                    This process uses proof-of-work to ensure security.
                  </p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-600">{success}</p>
            </div>
          )}

          <button
            onClick={handleMine}
            disabled={mining || pendingNFTs.length === 0}
            className="w-full bg-purple-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {mining ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Mining Block...
              </>
            ) : (
              <>
                <Cpu className="w-5 h-5" />
                Mine Block ({pendingNFTs.length} NFT{pendingNFTs.length !== 1 ? 's' : ''})
              </>
            )}
          </button>

          {mining && (
            <div className="mt-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
              <p className="text-sm text-purple-900 font-medium mb-2">Mining in progress...</p>
              <p className="text-xs text-purple-700">
                Calculating proof-of-work hash with required difficulty. This may take a moment.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
