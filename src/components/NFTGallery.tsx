import { useState, useEffect } from 'react';
import { Award, Package, CheckCircle, Clock, Search } from 'lucide-react';
import { NFTService } from '../lib/nft';
import { EducationalNFT } from '../lib/supabase';

export default function NFTGallery({ refresh }: { refresh?: number }) {
  const [nfts, setNfts] = useState<EducationalNFT[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [verifyingToken, setVerifyingToken] = useState('');
  const [verificationResult, setVerificationResult] = useState<any>(null);

  useEffect(() => {
    loadNFTs();
  }, [refresh]);

  const loadNFTs = async () => {
    try {
      setLoading(true);
      const data = await NFTService.getAllNFTs();
      setNfts(data);
    } catch (error) {
      console.error('Failed to load NFTs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (tokenId: string) => {
    setVerifyingToken(tokenId);
    try {
      const result = await NFTService.verifyNFT(tokenId);
      setVerificationResult(result);
    } catch (error) {
      console.error('Verification failed:', error);
    }
  };

  const filteredNFTs = nfts.filter(nft =>
    nft.token_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    nft.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    nft.credential_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    nft.institution.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const onChainNFTs = filteredNFTs.filter(nft => nft.block_id);
  const pendingNFTs = filteredNFTs.filter(nft => !nft.block_id);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-yellow-50 rounded-lg">
            <Award className="w-6 h-6 text-yellow-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">NFT Gallery</h2>
            <p className="text-sm text-gray-600">Browse all educational credentials</p>
          </div>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by token ID, student, title, or institution..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Total NFTs</p>
            <p className="text-2xl font-bold text-gray-900">{nfts.length}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">On Chain</p>
            <p className="text-2xl font-bold text-green-700">{onChainNFTs.length}</p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Pending</p>
            <p className="text-2xl font-bold text-yellow-700">{pendingNFTs.length}</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-600">Loading NFTs...</div>
        ) : filteredNFTs.length === 0 ? (
          <div className="text-center py-12 text-gray-600">
            {searchTerm ? 'No NFTs match your search' : 'No NFTs minted yet'}
          </div>
        ) : (
          <div className="space-y-4">
            {pendingNFTs.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-yellow-600" />
                  Pending (Not yet on blockchain)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pendingNFTs.map((nft) => (
                    <NFTCard key={nft.id} nft={nft} onVerify={handleVerify} />
                  ))}
                </div>
              </div>
            )}

            {onChainNFTs.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  On Blockchain
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {onChainNFTs.map((nft) => (
                    <NFTCard key={nft.id} nft={nft} onVerify={handleVerify} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {verificationResult && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Verification Result</h3>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {verificationResult.exists ? (
                <>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="text-green-900 font-medium">NFT exists and is valid</span>
                </>
              ) : (
                <span className="text-red-900 font-medium">NFT not found</span>
              )}
            </div>
            {verificationResult.exists && (
              <>
                <div className="flex items-center gap-2">
                  {verificationResult.onChain ? (
                    <>
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="text-gray-900">
                        On blockchain (Block #{verificationResult.blockNumber})
                      </span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-5 h-5 text-yellow-600" />
                      <span className="text-gray-900">Pending blockchain confirmation</span>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
          <button
            onClick={() => setVerificationResult(null)}
            className="mt-4 text-sm text-blue-600 hover:text-blue-700"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}

function NFTCard({ nft, onVerify }: { nft: EducationalNFT; onVerify: (tokenId: string) => void }) {
  const metadata = nft.metadata as any;

  return (
    <div className="bg-gradient-to-br from-blue-50 to-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-blue-600" />
          <span className="font-mono text-xs text-gray-600">{nft.token_id}</span>
        </div>
        {nft.block_id ? (
          <span className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
            <CheckCircle className="w-3 h-3" />
            On Chain
          </span>
        ) : (
          <span className="flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        )}
      </div>

      <h3 className="text-lg font-semibold text-gray-900 mb-1">{nft.credential_title}</h3>
      <p className="text-sm text-gray-600 mb-3">{nft.student_name}</p>

      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Institution:</span>
          <span className="text-gray-900 font-medium">{nft.institution}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Type:</span>
          <span className="text-gray-900 font-medium capitalize">{nft.credential_type}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Issue Date:</span>
          <span className="text-gray-900 font-medium">
            {new Date(nft.issue_date).toLocaleDateString()}
          </span>
        </div>

        {metadata?.skills && metadata.skills.length > 0 && (
          <div className="pt-2">
            <span className="text-xs text-gray-600 mb-1 block">Skills:</span>
            <div className="flex flex-wrap gap-1">
              {metadata.skills.map((skill: string, idx: number) => (
                <span key={idx} className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {metadata?.grade && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Grade:</span>
            <span className="text-gray-900 font-medium">{metadata.grade}</span>
          </div>
        )}
      </div>

      <button
        onClick={() => onVerify(nft.token_id)}
        className="w-full py-2 px-4 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        Verify Credential
      </button>
    </div>
  );
}
