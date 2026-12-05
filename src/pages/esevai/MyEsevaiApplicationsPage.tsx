import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MenuItem, Select as MuiSelect } from '@mui/material'
import toast from 'react-hot-toast'
import { esevaiApi } from '../../api/esevai'
import { useAuthStore } from '../../store/authStore'
import type { ESevaiApplicationListItem } from '../../types'
import { Search, Eye, FileStack, PencilLine, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PageBackButton } from '../../components/ui/PageBackButton'

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600',
  submitted: 'bg-blue-100 text-blue-700',
  payment_pending: 'bg-amber-100 text-amber-700',
  payment_verification: 'bg-amber-100 text-amber-700',
  under_review: 'bg-blue-100 text-blue-700',
  documents_required: 'bg-red-100 text-red-700',
  document_verification: 'bg-amber-100 text-amber-700',
  assigned: 'bg-purple-100 text-purple-700',
  processing: 'bg-purple-100 text-purple-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-slate-100 text-slate-500',
}

const fmt = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

export const MyEsevaiApplicationsPage: React.FC = () => {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const user = useAuthStore(s => s.user)
  const isMember = user?.role === 'member'
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<ESevaiApplicationListItem | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['my-esevai-applications', statusFilter, search],
    queryFn: () => esevaiApi.getApplications({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search ? { search } : {}),
    }).then(r => r.data),
  })

  const apps: ESevaiApplicationListItem[] = data?.results ?? data ?? []

  const deleteMutation = useMutation({
    mutationFn: (id: number) => esevaiApi.deleteApplication(id),
    onSuccess: () => {
      toast.success('Application deleted')
      qc.invalidateQueries({ queryKey: ['my-esevai-applications'] })
      setDeleteTarget(null)
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Could not delete application'),
  })

  return (
    <div>
      <div className="mb-6 flex items-start gap-3">
        <PageBackButton to="/app/dashboard" />
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{isMember ? 'Assigned E-Sevai Applications' : 'My E-Sevai Applications'}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {isMember ? 'Applications assigned to you for processing.' : 'Track the status of your submitted applications.'}
          </p>
        </div>
      </div>

      <div className="mb-5 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search application number..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-8 pr-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <MuiSelect
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          displayEmpty
          size="small"
          sx={{
            width: { xs: '100%', sm: 176 },
            minWidth: 0,
            borderRadius: 3,
            bgcolor: '#fff',
            '& .MuiSelect-select': { py: 1.05, fontSize: '0.875rem' },
          }}
          MenuProps={{
            slotProps: {
              paper: {
                sx: {
                  maxWidth: 'calc(100vw - 24px)',
                  maxHeight: 'min(320px, calc(100dvh - 24px))',
                  overflowX: 'hidden',
                  '& .MuiMenuItem-root': {
                    whiteSpace: 'normal',
                    overflowWrap: 'anywhere',
                    lineHeight: 1.35,
                  },
                },
              },
            },
          }}
          renderValue={value => value ? fmt(String(value)) : 'All statuses'}
        >
          <MenuItem value="">All statuses</MenuItem>
          {Object.keys(STATUS_COLORS).map(s => (
            <MenuItem key={s} value={s}>{fmt(s)}</MenuItem>
          ))}
        </MuiSelect>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-20 rounded-xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : apps.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
          <FileStack size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500 font-medium">No applications yet</p>
          {!isMember && (
            <button onClick={() => navigate('/app/esevai/services')} className="mt-3 text-sm text-blue-600 font-medium hover:underline">
              Browse E-Sevai services
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Application #</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Service</th>
                {isMember && <th className="text-left px-4 py-3 font-medium text-slate-500">Applicant</th>}
                <th className="text-left px-4 py-3 font-medium text-slate-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Payment</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Submitted</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Action</th>
              </tr>
            </thead>
            <tbody>
              {apps.map(a => (
                <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-700 cursor-pointer" onClick={() => navigate(`/app/esevai/applications/${a.id}`)}>{a.application_number}</td>
                  <td className="px-4 py-3 text-slate-600 cursor-pointer" onClick={() => navigate(`/app/esevai/applications/${a.id}`)}>{a.service_name}</td>
                  {isMember && <td className="px-4 py-3 text-slate-600 cursor-pointer" onClick={() => navigate(`/app/esevai/applications/${a.id}`)}>{a.applicant_full_name}</td>}
                  <td className="px-4 py-3 cursor-pointer" onClick={() => navigate(`/app/esevai/applications/${a.id}`)}>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[a.status] ?? 'bg-slate-100 text-slate-600'}`}>{fmt(a.status)}</span>
                  </td>
                  <td className="px-4 py-3 cursor-pointer" onClick={() => navigate(`/app/esevai/applications/${a.id}`)}>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${a.payment_status === 'verified' ? 'bg-emerald-100 text-emerald-700' : a.payment_status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>{fmt(a.payment_status)}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 cursor-pointer" onClick={() => navigate(`/app/esevai/applications/${a.id}`)}>{a.submitted_at ? new Date(a.submitted_at).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={(e) => { e.stopPropagation(); navigate(`/app/esevai/applications/${a.id}`) }} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        <Eye size={14} /> View
                      </button>
                      {a.status === 'draft' && (
                        <>
                          <button onClick={(e) => { e.stopPropagation(); navigate(`/app/esevai/applications/${a.id}/form`) }} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50">
                            <PencilLine size={14} /> Edit
                          </button>
                          <button onClick={(e) => {
                            e.stopPropagation()
                            setDeleteTarget(a)
                          }} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50">
                            <Trash2 size={14} /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete draft application"
        message={deleteTarget ? `Are you sure you want to delete draft application ${deleteTarget.application_number}? This action cannot be undone.` : ''}
        loading={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id)
        }}
      />
    </div>
  )
}
