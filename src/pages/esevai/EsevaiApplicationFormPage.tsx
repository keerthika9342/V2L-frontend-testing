import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { esevaiApi } from '../../api/esevai'
import { SignaturePad } from '../../components/esevai/SignaturePad'
import { SecureFilePreview } from '../../components/ui/SecureFilePreview'
import { DownloadFileButton } from '../../components/ui/DownloadFileButton'
import warningImage from '../../assets/warningimg.png'
import type { ESevaiApplicationDetail } from '../../types'
import {
  UploadCloud, CheckCircle2, AlertCircle, QrCode,
  User, FileText, PenTool, CreditCard, Send,
} from 'lucide-react'
import { PageBackButton } from '../../components/ui/PageBackButton'

const SectionCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; done?: boolean }> = ({ title, icon, children, done }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">{icon} {title}</h2>
      {done !== undefined && (
        done
          ? <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600"><CheckCircle2 size={14} /> Complete</span>
          : <span className="flex items-center gap-1 text-xs font-semibold text-amber-600"><AlertCircle size={14} /> Pending</span>
      )}
    </div>
    {children}
  </div>
)

export const EsevaiApplicationFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const appId = Number(id)

  const [editableInfo, setEditableInfo] = useState<Record<string, string> | null>(null)
  const [uploadingDocId, setUploadingDocId] = useState<number | null>(null)
  const [uploadingPayment, setUploadingPayment] = useState(false)
  const [savingSignature, setSavingSignature] = useState(false)

  const { data: app, isLoading } = useQuery({
    queryKey: ['esevai-application', appId],
    queryFn: () => esevaiApi.getApplication(appId).then(r => r.data as ESevaiApplicationDetail),
    enabled: !!appId,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['esevai-application', appId] })

  const infoMutation = useMutation({
    mutationFn: (data: object) => esevaiApi.updateApplication(appId, data),
    onSuccess: () => { toast.success('Details updated'); invalidate() },
  })

  const docUploadMutation = useMutation({
    mutationFn: ({ docId, file }: { docId: number; file: File }) => esevaiApi.uploadDocument(appId, docId, file),
    onMutate: ({ docId }) => setUploadingDocId(docId),
    onSuccess: () => { toast.success('Document uploaded'); invalidate() },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Upload failed'),
    onSettled: () => setUploadingDocId(null),
  })

  const signatureMutation = useMutation({
    mutationFn: (blob: Blob) => esevaiApi.uploadSignature(appId, blob),
    onMutate: () => setSavingSignature(true),
    onSuccess: () => { toast.success('Signature saved'); invalidate() },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Could not save signature'),
    onSettled: () => setSavingSignature(false),
  })

  const paymentMutation = useMutation({
    mutationFn: (file: File) => esevaiApi.uploadPaymentScreenshot(appId, file),
    onMutate: () => setUploadingPayment(true),
    onSuccess: () => { toast.success('Payment screenshot uploaded'); invalidate() },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Upload failed'),
    onSettled: () => setUploadingPayment(false),
  })

  const submitMutation = useMutation({
    mutationFn: () => esevaiApi.submitApplication(appId),
    onSuccess: (res) => {
      toast.success(`Application submitted! Number: ${res.data.application_number}`)
      navigate(`/app/esevai/applications/${appId}`)
    },
    onError: (e: any) => {
      const errors = e.response?.data?.errors
      toast.error(Array.isArray(errors) ? errors.join(' ') : (e.response?.data?.detail || 'Could not submit'))
    },
  })

  if (isLoading || !app) {
    return <div className="h-96 rounded-2xl bg-slate-100 animate-pulse" />
  }

  if (app.status !== 'draft') {
    return (
      <div className="max-w-xl mx-auto text-center py-16">
        <CheckCircle2 size={40} className="mx-auto text-emerald-500 mb-3" />
        <p className="font-semibold text-slate-700">This application has already been submitted.</p>
        <button onClick={() => navigate(`/app/esevai/applications/${appId}`)} className="mt-4 text-sm text-blue-600 font-medium hover:underline">
          View application details
        </button>
      </div>
    )
  }

  const info = editableInfo ?? {
    applicant_name: app.applicant_name, applicant_mobile: app.applicant_mobile,
    applicant_email: app.applicant_email, applicant_address: app.applicant_address,
    beneficiary_name: app.beneficiary_name, beneficiary_mobile: app.beneficiary_mobile,
    beneficiary_relation: app.beneficiary_relation,
  }

  const requiredDocsDone = app.mandatory_documents_complete
  const signatureDone = !!app.signature
  const paymentDone = !app.service.payment_required || (app.payment?.payment_screenshot ? true : false)
  const canSubmit = requiredDocsDone && signatureDone && paymentDone

  return (
    <div className="max-w-3xl mx-auto pb-24">
      <div className="mb-5 flex items-start gap-3">
        <PageBackButton to={`/app/esevai/applications/${appId}`} />
        <div>
          <h1 className="text-xl font-bold text-slate-800">Apply — {app.service.name}</h1>
          <p className="text-sm text-slate-500">Complete every section below, then submit your application.</p>
        </div>
      </div>

      <div className="space-y-5">
        {/* Applicant / Beneficiary info */}
        <SectionCard title="Applicant & Beneficiary Details" icon={<User size={16} />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Applicant Name</label>
              <input className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={info.applicant_name}
                onChange={e => setEditableInfo({ ...info, applicant_name: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Mobile</label>
              <input className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={info.applicant_mobile}
                onChange={e => setEditableInfo({ ...info, applicant_mobile: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Email</label>
              <input className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={info.applicant_email}
                onChange={e => setEditableInfo({ ...info, applicant_email: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Address</label>
              <input className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={info.applicant_address}
                onChange={e => setEditableInfo({ ...info, applicant_address: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Beneficiary Name</label>
              <input className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={info.beneficiary_name}
                onChange={e => setEditableInfo({ ...info, beneficiary_name: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Relation to Applicant</label>
              <input className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={info.beneficiary_relation}
                onChange={e => setEditableInfo({ ...info, beneficiary_relation: e.target.value })} />
            </div>
          </div>
          <button
            onClick={() => infoMutation.mutate(info)}
            disabled={infoMutation.isPending}
            className="mt-3 text-xs font-semibold text-blue-600 hover:underline disabled:text-blue-300"
          >
            {infoMutation.isPending ? 'Saving...' : 'Save Details'}
          </button>
        </SectionCard>

        {/* Documents */}
        <SectionCard title="Required Documents" icon={<FileText size={16} />} done={requiredDocsDone}>
          {app.documents.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold text-slate-600">Photo upload example</p>
              <img
                src={warningImage}
                alt="Examples of document photos: a clear, complete image to upload and a blurry, tilted, or cropped image to avoid"
                className="h-auto w-full rounded-xl border border-slate-200"
              />
            </div>
          )}
          {app.documents.length === 0 ? (
            <p className="text-sm text-slate-400">No documents required for this service.</p>
          ) : (
            <div className="space-y-3">
              {app.documents.map(doc => (
                <div key={doc.id} className="border border-slate-100 rounded-xl p-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        {doc.document_name}{' '}
                        {doc.is_required ? <span className="text-xs text-red-500">*</span> : <span className="text-xs text-slate-400">(optional)</span>}
                      </p>
                      <p className="text-xs text-slate-400">
                        {doc.verification_status === 'not_uploaded' && 'Not uploaded'}
                        {doc.verification_status === 'uploaded' && 'Uploaded — awaiting verification'}
                        {doc.verification_status === 'verified' && 'Verified'}
                        {doc.verification_status === 'rejected' && `Rejected: ${doc.rejection_reason}`}
                        {doc.verification_status === 'reupload_required' && `Re-upload required: ${doc.rejection_reason}`}
                      </p>
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-50">
                      <UploadCloud size={14} />
                      {uploadingDocId === doc.id ? 'Uploading...' : doc.uploaded_file ? 'Replace' : 'Upload'}
                      <input type="file" className="hidden" accept="application/pdf,image/*"
                        onChange={e => { const f = e.target.files?.[0]; if (f) docUploadMutation.mutate({ docId: doc.id, file: f }) }} />
                    </label>
                  </div>
                  {doc.file_url && (
                    <div className="mt-1">
                      <DownloadFileButton kind="document" id={doc.id} fileName={doc.file_name} sizeBytes={doc.file_size_bytes} variant="button" label="View uploaded file" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Signature */}
        <SectionCard title="Digital Signature" icon={<PenTool size={16} />} done={signatureDone}>
          <SignaturePad
            onSave={blob => signatureMutation.mutate(blob)}
            saving={savingSignature}
          />
          {app.signature && (
            <SecureFilePreview kind="signature" id={app.signature.id} alt="Saved signature" className="mt-2 h-16 object-contain" />
          )}
        </SectionCard>

        {/* Payment */}
        {app.service.payment_required && (
          <SectionCard title="Payment" icon={<CreditCard size={16} />} done={paymentDone}>
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              {app.service.payment_qr_code_url && (
                <div className="flex-shrink-0 text-center">
                  <img src={app.service.payment_qr_code_url} alt="Payment QR" className="w-32 h-32 object-contain border border-slate-200 rounded-lg" />
                  <p className="text-xs text-slate-400 mt-1 flex items-center justify-center gap-1"><QrCode size={12} /> Scan to pay</p>
                </div>
              )}
              <div className="flex-1">
                <p className="text-sm text-slate-700 font-medium">Amount: ₹{app.payment?.amount ?? app.service.service_fee}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Scan the QR code using PhonePe, Google Pay, Paytm, or any UPI app and complete the payment.
                  Then upload a screenshot of the successful payment below.
                </p>
                <label className="mt-3 cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-50">
                  <UploadCloud size={14} /> {uploadingPayment ? 'Uploading...' : app.payment?.payment_screenshot ? 'Replace Screenshot' : 'Upload Screenshot'}
                  <input type="file" className="hidden" accept="image/*"
                    onChange={e => { const f = e.target.files?.[0]; if (f) paymentMutation.mutate(f) }} />
                </label>
                {app.payment?.screenshot_url && (
                  <div className="mt-2">
                    <SecureFilePreview kind="payment" id={app.payment.id} alt="payment proof" className="w-24 h-24 object-cover rounded-lg border" />
                  </div>
                )}
                <p className="text-xs text-slate-400 mt-2">
                  Payment status: <span className="font-medium">{app.payment?.payment_status.replace(/_/g, ' ')}</span>
                  {' '}— uploading a screenshot does not auto-verify payment; our team will confirm it shortly.
                </p>
              </div>
            </div>
          </SectionCard>
        )}
      </div>

      {/* Sticky submit bar */}
      <div className="fixed bottom-0 left-0 right-0 sm:left-auto sm:right-auto sm:relative sm:mt-6 bg-white border-t sm:border sm:rounded-2xl border-slate-200 p-4 shadow-lg sm:shadow-sm">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 hidden sm:block">
            {canSubmit ? 'All requirements complete — ready to submit.' : 'Complete all required sections above before submitting.'}
          </div>
          <button
            onClick={() => submitMutation.mutate()}
            disabled={!canSubmit || submitMutation.isPending}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold rounded-xl px-6 py-3"
          >
            <Send size={16} /> {submitMutation.isPending ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </div>
    </div>
  )
}
