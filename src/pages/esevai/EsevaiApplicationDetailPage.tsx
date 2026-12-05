import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { esevaiApi } from '../../api/esevai'
import { useAuthStore } from '../../store/authStore'
import type { ESevaiApplicationDetail } from '../../types'
import {
  Download, UploadCloud, CheckCircle2, XCircle, ClipboardList,
  FileWarning, CreditCard, FileCheck, PenTool, PencilLine, Trash2,
} from 'lucide-react'
import { DownloadFileButton } from '../../components/ui/DownloadFileButton'
import { SecureFilePreview } from '../../components/ui/SecureFilePreview'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PageBackButton } from '../../components/ui/PageBackButton'
import { extractBlobError } from '../../utils/apiError'

const fmt = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

const STATUS_OPTIONS = [
  'submitted', 'payment_pending', 'payment_verification', 'under_review',
  'documents_required', 'document_verification', 'assigned', 'processing',
  'approved', 'rejected', 'completed', 'cancelled',
]

export const EsevaiApplicationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const user = useAuthStore(s => s.user)
  const appId = Number(id)
  const isMember = user?.role === 'member'
  const isProcessor = user?.role === 'member' || user?.role === 'admin' || user?.role === 'super_admin'

  const [docVerifyTarget, setDocVerifyTarget] = useState<number | null>(null)
  const [docVerifyStatus, setDocVerifyStatus] = useState('verified')
  const [docVerifyReason, setDocVerifyReason] = useState('')
  const [paymentVerifyOpen, setPaymentVerifyOpen] = useState(false)
  const [paymentVerifyStatus, setPaymentVerifyStatus] = useState('verified')
  const [paymentVerifyRemark, setPaymentVerifyRemark] = useState('')
  const [requestDocsOpen, setRequestDocsOpen] = useState(false)
  const [docsNote, setDocsNote] = useState('')
  const [statusOpen, setStatusOpen] = useState(false)
  const [newStatus, setNewStatus] = useState('')
  const [statusRemarks, setStatusRemarks] = useState('')
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [completeOpen, setCompleteOpen] = useState(false)
  const [finalDoc, setFinalDoc] = useState<File | null>(null)
  const [completeRemarks, setCompleteRemarks] = useState('')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const { data: app, isLoading } = useQuery({
    queryKey: ['esevai-application', appId],
    queryFn: () => esevaiApi.getApplication(appId).then(r => r.data as ESevaiApplicationDetail),
    enabled: !!appId,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['esevai-application', appId] })

  const deleteMutation = useMutation({
    mutationFn: () => esevaiApi.deleteApplication(appId),
    onSuccess: () => {
      toast.success('Draft application deleted')
      navigate('/app/esevai/applications')
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Could not delete draft'),
  })

  const reuploadMutation = useMutation({
    mutationFn: ({ docId, file }: { docId: number; file: File }) => esevaiApi.uploadDocument(appId, docId, file),
    onSuccess: () => { toast.success('Document re-uploaded'); invalidate() },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Upload failed'),
  })

  const docVerifyMutation = useMutation({
    mutationFn: () => esevaiApi.verifyDocument(appId, docVerifyTarget!, { verification_status: docVerifyStatus, rejection_reason: docVerifyReason }),
    onSuccess: () => { toast.success('Document verification updated'); invalidate(); setDocVerifyTarget(null); setDocVerifyReason('') },
    onError: (e: any) => toast.error(e.response?.data?.rejection_reason?.[0] || 'Error'),
  })

  const paymentVerifyMutation = useMutation({
    mutationFn: () => esevaiApi.verifyPayment(appId, { payment_status: paymentVerifyStatus, verification_remark: paymentVerifyRemark }),
    onSuccess: () => { toast.success('Payment verification updated'); invalidate(); setPaymentVerifyOpen(false); setPaymentVerifyRemark('') },
  })

  const requestDocsMutation = useMutation({
    mutationFn: () => esevaiApi.requestDocuments(appId, docsNote),
    onSuccess: () => { toast.success('Additional documents requested'); invalidate(); setRequestDocsOpen(false); setDocsNote('') },
  })

  const statusMutation = useMutation({
    mutationFn: () => esevaiApi.updateStatus(appId, { status: newStatus, remarks: statusRemarks }),
    onSuccess: () => { toast.success('Status updated'); invalidate(); setStatusOpen(false); setStatusRemarks('') },
  })

  const rejectMutation = useMutation({
    mutationFn: () => esevaiApi.reject(appId, rejectReason),
    onSuccess: () => { toast.success('Application rejected'); invalidate(); setRejectOpen(false); setRejectReason('') },
  })

  const approveMutation = useMutation({
    mutationFn: () => esevaiApi.approve(appId),
    onSuccess: () => { toast.success('Application approved'); invalidate() },
  })

  const completeMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      if (finalDoc) fd.append('final_document', finalDoc)
      if (completeRemarks) fd.append('remarks', completeRemarks)
      return esevaiApi.complete(appId, fd)
    },
    onSuccess: () => { toast.success('Application marked completed'); invalidate(); setCompleteOpen(false); setFinalDoc(null) },
  })

  const downloadMutation = useMutation({
    mutationFn: () => esevaiApi.download(appId),
    onSuccess: (res) => {
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `${app?.application_number ?? 'application'}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    },
    onError: async (e: any) => toast.error(await extractBlobError(e, 'Error downloading application PDF')),
  })

  if (isLoading || !app) return <div className="h-96 rounded-2xl bg-slate-100 animate-pulse" />

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
        <div className="flex min-w-0 items-start gap-3">
          <PageBackButton to="/app/esevai/applications" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-800">{app.application_number}</h1>
            <p className="text-sm text-slate-500">{app.service.name}</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">{fmt(app.status)}</span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">{fmt(app.payment_status)}</span>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap gap-2 mb-5">
        <button onClick={() => downloadMutation.mutate()} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg px-3 py-1.5 hover:bg-slate-50">
          <Download size={14} /> Download Application
        </button>
        <button
          onClick={() => {
            if (app.status !== 'draft') {
              toast('Only draft applications can be edited', { icon: 'ℹ️' })
              return
            }
            navigate(`/app/esevai/applications/${appId}/form`)
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg px-3 py-1.5 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
          disabled={app.status !== 'draft'}
        >
          <PencilLine size={14} /> Edit
        </button>
        <button
          onClick={() => {
            if (app.status !== 'draft') {
              toast('Only draft applications can be deleted', { icon: 'ℹ️' })
              return
            }
            setDeleteDialogOpen(true)
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-red-600 rounded-lg px-3 py-1.5 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
          disabled={app.status !== 'draft'}
        >
          <Trash2 size={14} /> Delete
        </button>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete draft application"
        message="Are you sure you want to delete this draft application? This action cannot be undone."
        loading={deleteMutation.isPending}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />

      {app.additional_documents_note && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800 mb-4">
          <strong>Additional documents requested:</strong> {app.additional_documents_note}
        </div>
      )}
      {app.rejection_reason && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-800 mb-4">
          <strong>Rejection reason:</strong> {app.rejection_reason}
        </div>
      )}
      {app.final_document_url && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-800 mb-4 flex items-center justify-between">
          <span>Your final document is ready.</span>
          <DownloadFileButton kind="final_document" id={app.id} fileName={app.final_document_name} sizeBytes={app.final_document_size_bytes} variant="button" label="Download" />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Applicant</h3>
          <p className="text-sm font-medium text-slate-800">{app.applicant_name}</p>
          <p className="text-xs text-slate-500">{app.applicant_mobile} · {app.applicant_email || '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Beneficiary</h3>
          <p className="text-sm font-medium text-slate-800">{app.beneficiary_name}</p>
          <p className="text-xs text-slate-500">{app.beneficiary_mobile} · {app.beneficiary_relation}</p>
        </div>
      </div>

      {/* Documents */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 mb-4">
        <h3 className="text-sm font-bold text-slate-700 mb-3">Documents</h3>
        <div className="space-y-2">
          {app.documents.map(doc => {
            const needsAction = !isMember && (doc.verification_status === 'rejected' || doc.verification_status === 'reupload_required')
            return (
              <div key={doc.id} className="flex items-center justify-between border border-slate-100 rounded-lg p-2.5 flex-wrap gap-2">
                <div>
                  <p className="text-sm text-slate-800">{doc.document_name} {doc.is_required && <span className="text-red-500">*</span>}</p>
                  {doc.file_url && <DownloadFileButton kind="document" id={doc.id} fileName={doc.file_name} sizeBytes={doc.file_size_bytes} fileWidth={doc.file_width} fileHeight={doc.file_height} variant="button" label="Download" />}
                  {doc.rejection_reason && <p className="text-xs text-red-500">{doc.rejection_reason}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    doc.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-700' :
                    doc.verification_status === 'rejected' || doc.verification_status === 'reupload_required' ? 'bg-red-100 text-red-700' :
                    doc.verification_status === 'uploaded' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}>{fmt(doc.verification_status)}</span>
                  {isProcessor && doc.uploaded_file && (
                    <button onClick={() => setDocVerifyTarget(doc.id)} className="text-xs font-medium text-blue-600 hover:underline">Verify</button>
                  )}
                  {needsAction && (
                    <label className="cursor-pointer text-xs font-medium text-blue-600 hover:underline">
                      Re-upload
                      <input type="file" className="hidden" accept="application/pdf,image/*"
                        onChange={e => { const f = e.target.files?.[0]; if (f) reuploadMutation.mutate({ docId: doc.id, file: f }) }} />
                    </label>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Signature */}
      {app.signature && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 mb-4">
          <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-1.5"><PenTool size={14} /> Digital Signature</h3>
          <div className="flex items-center gap-3">
            <SecureFilePreview kind="signature" id={app.signature.id} alt="signature" className="h-16 object-contain border rounded-lg bg-white" />
            <DownloadFileButton kind="signature" id={app.signature.id} fileName={app.signature.file_name} sizeBytes={app.signature.file_size_bytes} fileWidth={app.signature.file_width} fileHeight={app.signature.file_height} variant="button" />
          </div>
        </div>
      )}

      {/* Payment */}
      {app.payment && app.payment.payment_status !== 'not_required' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 mb-4">
          <h3 className="text-sm font-bold text-slate-700 mb-3">Payment</h3>
          <div className="flex items-center gap-4">
            {app.payment.screenshot_url && (
              <SecureFilePreview kind="payment" id={app.payment.id} alt="payment" className="w-20 h-20 object-cover rounded-lg border" />
            )}
            <div className="flex-1">
              <p className="text-sm text-slate-700">Amount: ₹{app.payment.amount}</p>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${app.payment.payment_status === 'verified' ? 'bg-emerald-100 text-emerald-700' : app.payment.payment_status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                {fmt(app.payment.payment_status)}
              </span>
            </div>
            {app.payment.screenshot_url && (
              <DownloadFileButton kind="payment" id={app.payment.id} fileName={app.payment.file_name} sizeBytes={app.payment.file_size_bytes} fileWidth={app.payment.file_width} fileHeight={app.payment.file_height} variant="button" />
            )}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-700 mb-3">Application Timeline</h3>
        <div className="space-y-3 border-l-2 border-slate-100 pl-4">
          {app.timeline.map(tl => (
            <div key={tl.id}>
              <p className="text-sm text-slate-800">{tl.action}</p>
              <p className="text-xs text-slate-400">{new Date(tl.created_at).toLocaleString()} {tl.performed_by_name && `· ${tl.performed_by_name}`}</p>
              {tl.remarks && <p className="text-xs text-slate-500 italic">"{tl.remarks}"</p>}
            </div>
          ))}
        </div>
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────── */}
      {docVerifyTarget && (
        <SimpleModal title="Verify Document" onClose={() => setDocVerifyTarget(null)}>
          <select value={docVerifyStatus} onChange={e => setDocVerifyStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3">
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
            <option value="reupload_required">Requires Re-upload</option>
          </select>
          {docVerifyStatus !== 'verified' && (
            <input value={docVerifyReason} onChange={e => setDocVerifyReason(e.target.value)} placeholder="Reason"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3" />
          )}
          <ModalActions onCancel={() => setDocVerifyTarget(null)} onConfirm={() => docVerifyMutation.mutate()} loading={docVerifyMutation.isPending} />
        </SimpleModal>
      )}

      {paymentVerifyOpen && (
        <SimpleModal title="Verify Payment" onClose={() => setPaymentVerifyOpen(false)}>
          <select value={paymentVerifyStatus} onChange={e => setPaymentVerifyStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3">
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          {paymentVerifyStatus === 'rejected' && (
            <input value={paymentVerifyRemark} onChange={e => setPaymentVerifyRemark(e.target.value)} placeholder="Reason"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3" />
          )}
          <ModalActions onCancel={() => setPaymentVerifyOpen(false)} onConfirm={() => paymentVerifyMutation.mutate()} loading={paymentVerifyMutation.isPending} />
        </SimpleModal>
      )}

      {requestDocsOpen && (
        <SimpleModal title="Request Additional Documents" onClose={() => setRequestDocsOpen(false)}>
          <input value={docsNote} onChange={e => setDocsNote(e.target.value)} placeholder="What's needed from the applicant?"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3" />
          <ModalActions onCancel={() => setRequestDocsOpen(false)} onConfirm={() => requestDocsMutation.mutate()} loading={requestDocsMutation.isPending} disabled={docsNote.length < 5} />
        </SimpleModal>
      )}

      {statusOpen && (
        <SimpleModal title="Update Status" onClose={() => setStatusOpen(false)}>
          <select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3">
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{fmt(s)}</option>)}
          </select>
          <input value={statusRemarks} onChange={e => setStatusRemarks(e.target.value)} placeholder="Remarks (optional)"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3" />
          <ModalActions onCancel={() => setStatusOpen(false)} onConfirm={() => statusMutation.mutate()} loading={statusMutation.isPending} />
        </SimpleModal>
      )}

      {rejectOpen && (
        <SimpleModal title="Reject Application" onClose={() => setRejectOpen(false)}>
          <input value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Rejection reason"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3" />
          <ModalActions onCancel={() => setRejectOpen(false)} onConfirm={() => rejectMutation.mutate()} loading={rejectMutation.isPending} disabled={rejectReason.length < 5} danger />
        </SimpleModal>
      )}

      {completeOpen && (
        <SimpleModal title="Mark as Completed" onClose={() => setCompleteOpen(false)}>
          <p className="text-xs text-slate-500 mb-2">Optionally attach the final government-issued document.</p>
          <input type="file" accept="application/pdf,image/*" onChange={e => setFinalDoc(e.target.files?.[0] ?? null)} className="text-sm mb-3" />
          <input value={completeRemarks} onChange={e => setCompleteRemarks(e.target.value)} placeholder="Remarks (optional)"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3" />
          <ModalActions onCancel={() => setCompleteOpen(false)} onConfirm={() => completeMutation.mutate()} loading={completeMutation.isPending} />
        </SimpleModal>
      )}
    </div>
  ) 
}

const SimpleModal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
    <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5" onClick={e => e.stopPropagation()}>
      <h2 className="font-bold text-slate-800 mb-3">{title}</h2>
      {children} 
    </div>
  </div>
)

const ModalActions: React.FC<{ onCancel: () => void; onConfirm: () => void; loading?: boolean; disabled?: boolean; danger?: boolean }> = ({ onCancel, onConfirm, loading, disabled, danger }) => (
  <div className="flex gap-2 justify-end pt-2">
    <button onClick={onCancel} className="px-3 py-1.5 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50">Cancel</button>
    <button onClick={onConfirm} disabled={disabled || loading}
      className={`px-4 py-1.5 text-sm font-semibold text-white rounded-lg ${danger ? 'bg-red-600 hover:bg-red-700 disabled:bg-red-300' : 'bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300'}`}>
      {loading ? 'Submitting...' : 'Confirm'}
    </button>
  </div>
)
   