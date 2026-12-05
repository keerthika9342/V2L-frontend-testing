import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { esevaiApi } from '../../api/esevai'
import type { ESevaiService } from '../../types'
import { Clock, IndianRupee, FileCheck2, Info, QrCode, ChevronRight, BookOpen } from 'lucide-react'
import { PageBackButton } from '../../components/ui/PageBackButton'

export const EsevaiServiceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [autoApplied, setAutoApplied] = useState(false)

  const { data: service, isLoading } = useQuery({
    queryKey: ['esevai-service', id],
    queryFn: () => esevaiApi.getService(Number(id)).then(r => r.data as ESevaiService),
    enabled: !!id,
  })

  const applyMutation = useMutation({
    mutationFn: () => esevaiApi.createApplication(Number(id)),
    onSuccess: (res) => navigate(`/app/esevai/applications/${res.data.id}/form`),
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Could not start application'),
  })

  useEffect(() => {
    if (searchParams.get('apply') === '1' && service && !autoApplied) {
      setAutoApplied(true)
      applyMutation.mutate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, autoApplied])

  if (isLoading || !service) {
    return <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
  }

  return (
    <div className="max-w-3xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {service.service_image_url && (
          <img src={service.service_image_url} alt={service.name} className="mb-5 max-h-72 w-full rounded-xl object-cover" />
        )}
        <span className="inline-block text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full mb-2">
          {service.category_name}
        </span>
        <div className="flex items-center gap-3">
          <PageBackButton to="/app/esevai/services" />
          <h1 className="text-xl font-bold text-slate-800">{service.name}</h1>
        </div>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">{service.description || service.short_description}</p>

        <div className="flex flex-wrap gap-6 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <IndianRupee size={16} className="text-slate-400" />
            <span className="font-medium text-slate-700">{service.payment_required ? `₹${service.service_fee} service fee` : 'Free service'}</span>
          </div>
          {service.processing_time && (
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-slate-400" />
              <span className="font-medium text-slate-700">{service.processing_time}</span>
            </div>
          )}
        </div>

        {service.instructions && (
          <div className="mt-4 flex gap-2 bg-amber-50 border border-amber-100 rounded-xl p-3 text-sm text-amber-800">
            <Info size={16} className="flex-shrink-0 mt-0.5" />
            <p>{service.instructions}</p>
          </div>
        )}

        {service.payment_required && service.payment_qr_code_url && (
          <div className="mt-4 flex items-center gap-3 bg-slate-50 rounded-xl p-3">
            <QrCode size={18} className="text-slate-400" />
            <p className="text-xs text-slate-500">Payment QR code will be shown during the application after your documents are ready.</p>
          </div>
        )}

        <div className="mt-6">
          <h2 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
            <FileCheck2 size={16} /> Required Documents
          </h2>
          {service.required_documents.length === 0 ? (
            <p className="text-sm text-slate-400">No documents required for this service.</p>
          ) : (
            <div className="space-y-2">
              {service.required_documents.map(doc => (
                <div key={doc.id} className="flex items-start justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      {doc.document_name}{' '}
                      {doc.is_required ? (
                        <span className="text-xs text-red-500 font-semibold">Required</span>
                      ) : (
                        <span className="text-xs text-slate-400 font-semibold">Optional</span>
                      )}
                    </p>
                    {doc.description && <p className="text-xs text-slate-500">{doc.description}</p>}
                  </div>
                  <span className="text-xs text-slate-400 flex-shrink-0 ml-3">{doc.allowed_file_types.toUpperCase()}, max {doc.max_file_size_mb}MB</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {service.terms && (
          <details className="mt-4 text-sm text-slate-500">
            <summary className="cursor-pointer font-medium text-slate-600">Terms & Conditions</summary>
            <p className="mt-2 leading-relaxed">{service.terms}</p>
          </details>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => applyMutation.mutate()}
            disabled={applyMutation.isPending}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium rounded-xl px-6 py-3"
          >
            {applyMutation.isPending ? 'Starting application...' : 'Apply Now'} <ChevronRight size={16} />
          </button>
          <button
            onClick={() => navigate(`/app/esevai/services/${service.id}/guide`)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 border border-blue-200 text-blue-700 hover:bg-blue-50 font-medium rounded-xl px-6 py-3"
          >
            <BookOpen size={16} /> How to Apply
          </button>
        </div>
      </div>
    </div>
  )
}
