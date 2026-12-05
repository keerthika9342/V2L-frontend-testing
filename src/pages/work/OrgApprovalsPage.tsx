import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useAuthStore } from '../../store/authStore'
import { PageBackButton } from '../../components/ui/PageBackButton'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Badge } from '../../components/ui/Badge'
import {
  getPendingOrganisations, approveOrganisation, rejectOrganisation,
  type Organisation,
} from '../../api/work'
import {
  Building2, MapPin, Mail, Phone, Globe,
  CheckCircle, XCircle, Clock, ChevronRight,
} from 'lucide-react'

const fmt = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

export const OrgApprovalsPage: React.FC = () => {
  const user = useAuthStore(s => s.user)
  const qc   = useQueryClient()

  const [selectedOrg, setSelectedOrg]   = useState<Organisation | null>(null)
  const [rejectModal, setRejectModal]   = useState<Organisation | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [approveNote, setApproveNote]   = useState('')
  const [confirmApprove, setConfirmApprove] = useState<Organisation | null>(null)

  const { data: pending = [], isLoading } = useQuery<Organisation[]>({
    queryKey: ['pending-orgs'],
    queryFn: getPendingOrganisations,
  })

  const approveMut = useMutation({
    mutationFn: (org: Organisation) => approveOrganisation(org.id, approveNote),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pending-orgs'] })
      toast.success('Organisation approved / forwarded!')
      setConfirmApprove(null)
      setApproveNote('')
      setSelectedOrg(null)
    },
    onError: () => toast.error('Failed to approve.'),
  })

  const rejectMut = useMutation({
    mutationFn: (org: Organisation) => rejectOrganisation(org.id, rejectReason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pending-orgs'] })
      toast.success('Organisation rejected.')
      setRejectModal(null)
      setRejectReason('')
      setSelectedOrg(null)
    },
    onError: () => toast.error('Failed to reject.'),
  })

  return (
    <div className="space-y-6 pb-4">
      {/* Page hero */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-sky-50 px-5 py-6 shadow-[0_12px_34px_rgba(37,99,235,0.10)] sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-blue-200/35" />
        <div className="pointer-events-none absolute -bottom-20 right-28 h-40 w-40 rounded-full bg-sky-200/25" />
        <div className="pointer-events-none absolute left-1/2 top-5 h-12 w-12 rounded-full border-[10px] border-blue-100/70" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-lg shadow-blue-200/70 ring-4 ring-white sm:h-14 sm:w-14">
              <Building2 size={27} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-blue-600">Review workspace</p>
              <div className="mt-1 flex items-center gap-2">
                <PageBackButton to="/app/work" />
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Organisation Approvals</h1>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
                Verify submitted organisations, review their approval history, and move valid requests through the approval chain.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:min-w-[240px]">
            <div className="rounded-2xl border border-blue-100 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-sm">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Pending</p>
              <p className="mt-1 text-2xl font-extrabold text-blue-700">{pending.length}</p>
            </div>
            <div className="rounded-2xl border border-blue-100 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-sm">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Your role</p>
              <p className="mt-1 truncate text-sm font-extrabold capitalize text-slate-700">{user?.role?.replace('_', ' ') || 'Approver'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Queue heading */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
              <Clock size={16} />
            </span>
            <h2 className="text-base font-bold text-slate-800">Pending review queue</h2>
          </div>
          <p className="mt-1 pl-10 text-xs leading-5 text-slate-500">Requests are ordered by the data returned from the approval API.</p>
        </div>
        {!isLoading && pending.length > 0 && (
          <span className="w-fit rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            {pending.length} awaiting action
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map(item => (
            <div key={item} className="animate-pulse rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex gap-3">
                <div className="h-14 w-14 rounded-2xl bg-slate-100" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-4 w-1/2 rounded bg-slate-100" />
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                  <div className="h-3 w-2/3 rounded bg-slate-100" />
                </div>
              </div>
              <div className="mt-5 h-20 rounded-2xl bg-slate-50" />
            </div>
          ))}
        </div>
      ) : pending.length === 0 ? (
        <div className="relative overflow-hidden rounded-3xl border border-dashed border-blue-200 bg-gradient-to-b from-blue-50/70 to-white px-5 py-16 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white text-blue-600 shadow-sm ring-1 ring-blue-100">
            <CheckCircle size={32} />
          </div>
          <p className="mt-4 font-bold text-slate-800">All caught up</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">There are no organisations waiting for your approval right now.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {pending.map(org => (
            <article
              key={org.id}
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_4px_18px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_14px_35px_rgba(37,99,235,0.10)]"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-700 via-blue-500 to-sky-400" />
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3.5">
                  {org.logo_url ? (
                    <img
                      src={org.logo_url}
                      alt={org.name}
                      className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-sm"
                    />
                  ) : (
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-50 to-sky-100 text-blue-600 ring-1 ring-blue-100">
                      <Building2 size={24} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-extrabold text-slate-800">{org.name}</h3>
                        <p className="mt-0.5 text-xs font-medium text-blue-600">{org.category_name}</p>
                      </div>
                      <Badge label="Pending" variant="yellow" />
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-slate-500">
                      Submitted by <span className="font-semibold text-slate-700">{org.owner_name}</span>
                      <span className="mx-1.5 text-slate-300">•</span>{fmt(org.created_at)}
                    </p>
                  </div>
                </div>

                {org.description && (
                  <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">{org.description}</p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {org.area_name && (
                    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-100">
                      <MapPin size={13} className="shrink-0 text-blue-500" />
                      <span className="truncate">{org.area_name} {org.area_pin_code && `(${org.area_pin_code})`}</span>
                    </div>
                  )}
                  {org.email && (
                    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-100">
                      <Mail size={13} className="shrink-0 text-blue-500" />
                      <span className="truncate">{org.email}</span>
                    </div>
                  )}
                  {org.phone && (
                    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-100">
                      <Phone size={13} className="shrink-0 text-blue-500" />
                      <span className="truncate">{org.phone}</span>
                    </div>
                  )}
                  {org.website && (
                    <a
                      href={org.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 ring-1 ring-blue-100 transition hover:bg-blue-100"
                    >
                      <Globe size={13} className="shrink-0" />
                      <span className="truncate">{org.website}</span>
                    </a>
                  )}
                </div>

                {org.approval_logs.length > 0 && (
                  <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                    <div className="mb-2.5 flex items-center justify-between">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Approval trail</p>
                      <span className="text-[10px] font-medium text-slate-400">{org.approval_logs.length} update{org.approval_logs.length !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="space-y-2">
                      {org.approval_logs.map(log => (
                        <div key={log.id} className="flex min-w-0 items-center gap-2 text-xs">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${
                            log.action === 'approved' ? 'bg-emerald-500' :
                            log.action === 'rejected' ? 'bg-red-500' : 'bg-amber-400'
                          }`} />
                          <span className="truncate font-semibold text-slate-700">{log.actor_name}</span>
                          <span className="capitalize text-slate-500">{log.action}</span>
                          <span className="ml-auto shrink-0 text-slate-400">{fmt(log.acted_at)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                  <button
                    onClick={() => setSelectedOrg(org)}
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-blue-100 bg-blue-50 px-3 text-xs font-bold text-blue-700 transition hover:border-blue-200 hover:bg-blue-100 sm:mr-auto"
                  >
                    View details <ChevronRight size={14} />
                  </button>
                  <div className="grid grid-cols-2 gap-2 sm:flex">
                    <Button
                      variant="danger"
                      size="sm"
                      className="min-h-10 justify-center"
                      onClick={() => { setRejectModal(org); setRejectReason('') }}
                    >
                      <XCircle size={14} /> Reject
                    </Button>
                    <Button
                      size="sm"
                      className="min-h-10 justify-center bg-blue-600 text-white hover:bg-blue-700"
                      onClick={() => { setConfirmApprove(org); setApproveNote('') }}
                    >
                      <CheckCircle size={14} /> Approve
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detail modal */}
      {selectedOrg && (
        <Modal open={!!selectedOrg} onClose={() => setSelectedOrg(null)} title="Organisation Details" size="lg">
          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-sky-50 p-4 sm:p-5">
              <div className="flex items-start gap-4">
                {selectedOrg.logo_url ? (
                  <img src={selectedOrg.logo_url} alt={selectedOrg.name} className="h-16 w-16 shrink-0 rounded-2xl border border-white bg-white object-cover shadow-sm" />
                ) : (
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-200">
                    <Building2 size={28} />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold text-slate-800">{selectedOrg.name}</h3>
                  <p className="mt-0.5 text-sm font-medium text-blue-600">{selectedOrg.category_name}</p>
                  <p className="mt-2 text-xs text-slate-500">Owner: <span className="font-semibold text-slate-700">{selectedOrg.owner_name}</span></p>
                </div>
              </div>
            </div>

            {selectedOrg.description && (
              <div>
                <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">About organisation</p>
                <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">{selectedOrg.description}</p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {selectedOrg.email && <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600"><Mail size={15} className="shrink-0 text-blue-500" /><span className="truncate">{selectedOrg.email}</span></div>}
              {selectedOrg.phone && <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600"><Phone size={15} className="shrink-0 text-blue-500" /><span>{selectedOrg.phone}</span></div>}
              {selectedOrg.website && <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600"><Globe size={15} className="shrink-0 text-blue-500" /><a href={selectedOrg.website} target="_blank" rel="noopener noreferrer" className="truncate font-medium text-blue-600 hover:underline">{selectedOrg.website}</a></div>}
              {selectedOrg.area_name && <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600"><MapPin size={15} className="shrink-0 text-blue-500" /><span className="truncate">{selectedOrg.area_name} {selectedOrg.area_pin_code && `(${selectedOrg.area_pin_code})`}</span></div>}
            </div>

            {selectedOrg.address && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Address</p>
                <p className="text-sm leading-6 text-slate-600">{selectedOrg.address}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 sm:flex sm:justify-end">
              <Button variant="danger" size="sm" className="min-h-10 justify-center" onClick={() => { setSelectedOrg(null); setRejectModal(selectedOrg); setRejectReason('') }}>
                <XCircle size={14} /> Reject
              </Button>
              <Button size="sm" className="min-h-10 justify-center bg-blue-600 text-white hover:bg-blue-700" onClick={() => { setSelectedOrg(null); setConfirmApprove(selectedOrg); setApproveNote('') }}>
                <CheckCircle size={14} /> Approve
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Confirm approve modal */}
      {confirmApprove && (
        <Modal open={!!confirmApprove} onClose={() => setConfirmApprove(null)} title="Approve Organisation" size="sm">
          <div className="space-y-5">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white"><CheckCircle size={20} /></span>
                <div>
                  <p className="text-sm font-bold text-slate-800">Approve {confirmApprove.name}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">This request will move to the next approval level, or become fully approved if you are the final approver.</p>
                </div>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Note <span className="font-normal text-slate-400">(optional)</span></label>
              <textarea
                className="min-h-24 w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                rows={3}
                placeholder="Add context for the next approver..."
                value={approveNote}
                onChange={e => setApproveNote(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <Button variant="secondary" className="min-h-10 justify-center" onClick={() => setConfirmApprove(null)}>Cancel</Button>
              <Button className="min-h-10 justify-center bg-blue-600 text-white hover:bg-blue-700" onClick={() => approveMut.mutate(confirmApprove)} loading={approveMut.isPending}>
                <CheckCircle size={14} /> Confirm
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reject modal */}
      {rejectModal && (
        <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Organisation" size="sm">
          <div className="space-y-5">
            <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-100 text-red-600"><XCircle size={20} /></span>
                <div>
                  <p className="text-sm font-bold text-slate-800">Reject {rejectModal.name}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">The owner will receive the reason you provide below.</p>
                </div>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Rejection reason *</label>
              <textarea
                className="min-h-28 w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-red-400 focus:ring-4 focus:ring-red-100"
                rows={4}
                placeholder="Explain why this organisation cannot be approved..."
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
              />
              <p className="mt-1 text-right text-[11px] text-slate-400">{rejectReason.trim().length} characters</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <Button variant="secondary" className="min-h-10 justify-center" onClick={() => setRejectModal(null)}>Cancel</Button>
              <Button variant="danger" className="min-h-10 justify-center" onClick={() => rejectMut.mutate(rejectModal)} loading={rejectMut.isPending} disabled={!rejectReason.trim()}>
                <XCircle size={14} /> Reject
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
