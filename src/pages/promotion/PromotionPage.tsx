import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { promotionApi } from '../../api/tickets'
import { useAuthStore } from '../../store/authStore'
import { PageBackButton } from '../../components/ui/PageBackButton'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Badge } from '../../components/ui/Badge'
import { TrendingUp, Star, CheckCircle, XCircle } from 'lucide-react'

export const PromotionPage: React.FC = () => {
  const user = useAuthStore(s => s.user)
  const qc = useQueryClient()
  const [nominateModal, setNominateModal] = useState(false)
  const [selectedNominee, setSelectedNominee] = useState<any>(null)
  const [selectedMembers, setSelectedMembers] = useState<number[]>([])
  const [rejectModal, setRejectModal] = useState<any>(null)
  const [rejectReason, setRejectReason] = useState('')

  const { data: checkData } = useQuery({
    queryKey: ['promotion-check'],
    queryFn: () => promotionApi.check().then(r => r.data),
    enabled: user?.role === 'leader',
  })

  const { data: profileData } = useQuery({
    queryKey: ['leader-profile'],
    queryFn: () => promotionApi.myProfile().then(r => r.data),
    enabled: user?.role === 'leader',
  })

  const { data: requestsData } = useQuery({
    queryKey: ['my-promotion-requests'],
    queryFn: () => promotionApi.list().then(r => r.data),
  })

  const requestMutation = useMutation({
    mutationFn: (data: object) => promotionApi.request(data),
    onSuccess: () => {
      toast.success('Promotion request submitted!')
      qc.invalidateQueries({ queryKey: ['promotion-check'] })
      qc.invalidateQueries({ queryKey: ['my-promotion-requests'] })
      setNominateModal(false)
      setSelectedNominee(null)
      setSelectedMembers([])
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error'),
  })

  const approveMutation = useMutation({
    mutationFn: (id: number) => promotionApi.approve(id),
    onSuccess: () => { toast.success('Approved!'); qc.invalidateQueries({ queryKey: ['my-promotion-requests'] }) },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error'),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      promotionApi.reject(id, reason),
    onSuccess: () => {
      toast.success('Rejected')
      qc.invalidateQueries({ queryKey: ['my-promotion-requests'] })
      setRejectModal(null)
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error'),
  })

  const toggleMember = (id: number) => {
    setSelectedMembers(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    )
  }

  const allMembers: any[] = checkData?.all_members ?? []
  const pendingRequests: any[] = (requestsData?.results ?? requestsData ?? []).filter(
    (r: any) => r.status === 'pending'
  )
  const myRequests: any[] = requestsData?.results ?? requestsData ?? []

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6 flex items-center gap-3">
        <PageBackButton to="/app/dashboard" />
        <h1 className="text-xl font-bold text-gray-800">Promotions</h1>
      </div>

      {/* Leader stars card */}
      {profileData && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: profileData.leader_level_color || '#6366f1' }}>
              {profileData.leader_level_name?.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-gray-800">{profileData.leader_level_name}</p>
              <p className="text-xs text-gray-400">
                {profileData.member_count} members · threshold: {profileData.leader_level?.member_threshold ?? '—'}
              </p>
            </div>
            {profileData.promotion_due && (
              <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-medium animate-pulse">
                ⬆️ Promotion due
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Star size={16} className="text-yellow-500" />
                <span className="text-xs text-gray-500">Personal Stars</span>
              </div>
              <p className="text-2xl font-bold text-yellow-600">{profileData.personal_stars}</p>
              <p className="text-xs text-gray-400">{profileData.personal_tickets_rated} tickets rated</p>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingUp size={16} className="text-purple-500" />
                <span className="text-xs text-gray-500">Performance Stars</span>
              </div>
              <p className="text-2xl font-bold text-purple-600">{profileData.performance_stars}</p>
              <p className="text-xs text-gray-400">from all members below</p>
            </div>
          </div>
        </div>
      )}

      {/* Promotion due — nominate */}
      {checkData?.promotion_due && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 mb-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-amber-800 flex items-center gap-2">
                <TrendingUp size={18} /> Promotion Threshold Reached
              </p>
              <p className="text-sm text-amber-700 mt-1">
                You have {checkData.member_count} members (threshold: {checkData.threshold}).
                Nominate a member to become a new leader.
              </p>
              {checkData.suggested_nominee && (
                <p className="text-xs text-amber-600 mt-2">
                  💡 Suggested: <strong>{checkData.suggested_nominee.full_name}</strong>
                  {' '}(⭐ {checkData.suggested_nominee.star_count} stars)
                </p>
              )}
            </div>
            <Button size="sm" onClick={() => setNominateModal(true)}
              className="bg-amber-600 hover:bg-amber-700 text-white flex-shrink-0">
              Nominate
            </Button>
          </div>
        </div>
      )}

      {/* Pending approvals for this leader */}
      {pendingRequests.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
          <h2 className="font-semibold text-gray-800 mb-3">Pending Approvals</h2>
          <div className="space-y-3">
            {pendingRequests.map((req: any) => (
              <div key={req.id} className="border border-yellow-200 bg-yellow-50/30 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-medium text-gray-800">
                      Promote <strong>{req.nominee_name}</strong> → {req.target_level_name}
                    </p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Requested by: {req.requesting_leader_name} · ⭐ {req.nominee_stars} stars
                    </p>
                    {req.suggested_nominee_name !== req.nominee_name && (
                      <p className="text-xs text-amber-600 mt-0.5">
                        💡 System suggested: {req.suggested_nominee_name}
                      </p>
                    )}
                    {req.members_to_transfer_detail?.length > 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        Transfer: {req.members_to_transfer_detail.map((m: any) => m.full_name).join(', ')}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" loading={approveMutation.isPending}
                      onClick={() => approveMutation.mutate(req.id)}
                      className="bg-green-600 hover:bg-green-700 text-white">
                      <CheckCircle size={14} /> Approve
                    </Button>
                    <Button size="sm" variant="danger"
                      onClick={() => { setRejectModal(req); setRejectReason('') }}>
                      <XCircle size={14} /> Reject
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="font-semibold text-gray-800 mb-3">Promotion History</h2>
        {myRequests.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No promotion requests yet</p>
        ) : (
          <div className="space-y-2">
            {myRequests.map((req: any) => (
              <div key={req.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {req.nominee_name} → {req.target_level_name}
                  </p>
                  <p className="text-xs text-gray-400">{new Date(req.created_at).toLocaleDateString()}</p>
                </div>
                <Badge
                  label={req.status}
                  variant={req.status === 'approved' ? 'green' : req.status === 'rejected' ? 'red' : 'yellow'}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Nominate modal */}
      <Modal open={nominateModal} onClose={() => setNominateModal(false)} title="Nominate for Promotion" size="lg">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Select which member to promote as a new leader.
            {checkData?.suggested_nominee && (
              <span className="ml-1 text-amber-600">
                Suggested: <strong>{checkData.suggested_nominee.full_name}</strong>
              </span>
            )}
          </p>

          {/* Member selection */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Select Nominee</p>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {allMembers.map(m => (
                <label key={m.id}
                  className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors
                    ${selectedNominee?.id === m.id ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                  <input type="radio" name="nominee" value={m.id}
                    checked={selectedNominee?.id === m.id}
                    onChange={() => setSelectedNominee(m)}
                    className="text-indigo-600" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-gray-800">{m.full_name}</span>
                    {checkData?.suggested_nominee?.id === m.id && (
                      <span className="ml-2 text-xs text-amber-600">💡 Suggested</span>
                    )}
                  </div>
                  <span className="text-sm text-yellow-600">⭐ {m.star_count}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Members to transfer */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              Select Members to Transfer to New Leader
            </p>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {allMembers.filter(m => m.id !== selectedNominee?.id).map(m => (
                <label key={m.id}
                  className="flex items-center gap-3 p-2 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" value={m.id}
                    checked={selectedMembers.includes(m.id)}
                    onChange={() => toggleMember(m.id)}
                    className="text-indigo-600 rounded" />
                  <span className="text-sm text-gray-700">{m.full_name}</span>
                  <span className="ml-auto text-xs text-yellow-600">⭐ {m.star_count}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setNominateModal(false)}>Cancel</Button>
            <Button
              loading={requestMutation.isPending}
              disabled={!selectedNominee}
              onClick={() => requestMutation.mutate({
                nominee_id: selectedNominee?.id,
                members_to_transfer: selectedMembers,
              })}
              className="bg-indigo-600 hover:bg-indigo-700 text-white">
              Submit Promotion Request
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject modal */}
      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Promotion">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Rejecting: <strong>{rejectModal?.nominee_name}</strong>
          </p>
          <Input label="Reason" value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setRejectModal(null)}>Cancel</Button>
            <Button variant="danger" loading={rejectMutation.isPending}
              disabled={!rejectReason.trim()}
              onClick={() => rejectModal && rejectMutation.mutate({ id: rejectModal.id, reason: rejectReason })}>
              Reject
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}