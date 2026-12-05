import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, CheckCircle2, ExternalLink, FileCheck2, Info } from 'lucide-react'
import { esevaiApi } from '../../api/esevai'
import type { ESevaiService } from '../../types'
import { PageBackButton } from '../../components/ui/PageBackButton'

export const EsevaiApplicationGuidePage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: service, isLoading } = useQuery({
    queryKey: ['esevai-service-guide', id],
    queryFn: () => esevaiApi.getService(Number(id)).then(r => r.data as ESevaiService),
    enabled: !!id,
  })

  if (isLoading || !service) {
    return <div className="max-w-3xl h-64 rounded-2xl bg-slate-100 animate-pulse" />
  }

  return (
    <div className="max-w-3xl">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full mb-2">
          <BookOpen size={13} /> Application guide
        </span>
        <div className="flex items-center gap-3">
          <PageBackButton to={`/app/esevai/services/${service.id}`} />
          <h1 className="text-2xl font-bold text-slate-800">{service.name}</h1>
        </div>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          {service.guide_description || service.description || service.short_description}
        </p>
        {service.official_portal_url && (
          <a href={service.official_portal_url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800">
            Open official government portal <ExternalLink size={14} />
          </a>
        )}
      </header>

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-800"><FileCheck2 size={18} /> Keep these documents ready</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {service.required_documents.map(doc => (
            <div key={doc.id} className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-100 p-3">
              <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0 text-emerald-600" />
              <span className="text-sm text-slate-700">{doc.document_name}{!doc.is_required && <span className="text-xs text-slate-400"> (optional)</span>}</span>
            </div>
          ))}
        </div>
      </section>

      {service.guide_eligibility && (
        <section className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm text-blue-900">
          <h2 className="flex items-center gap-2 font-bold"><Info size={17} /> Eligibility</h2>
          <p className="mt-2 leading-relaxed whitespace-pre-line">{service.guide_eligibility}</p>
        </section>
      )}

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-800">How to Apply for {service.name}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Follow these service-specific steps on the official portal. Portal labels and requirements may change.</p>
        {service.steps_media_url ? (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {service.steps_media_url.toLowerCase().endsWith('.pdf') ? (
              <iframe src={service.steps_media_url} title={`Steps for ${service.name}`} className="h-[32rem] w-full" />
            ) : (
              <img src={service.steps_media_url} alt={`Steps for ${service.name}`} loading="lazy" decoding="async" className="max-h-[42rem] w-full object-contain" />
            )}
          </div>
        ) : null}
        {service.application_steps.length === 0 && !service.steps_media_url ? (
          <p className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">Application steps for this service will be updated soon.</p>
        ) : service.application_steps.length > 0 ? (
          <div className="mt-5 space-y-6">
            {service.application_steps.map(step => (
              <article key={step.id} className="grid gap-4 sm:grid-cols-[2.5rem_1fr]">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">{step.step_number}</div>
                <div>
                  <h3 className="font-bold text-slate-800">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.description}</p>
                  {step.instruction && <p className="mt-2 rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm leading-relaxed text-amber-800"><strong>Important:</strong> {step.instruction}</p>}
                  {step.image_url && (
                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 shadow-sm">
                      <img src={step.image_url} alt={`Illustration for step ${step.step_number}: ${step.title}`} loading="lazy" decoding="async" className="max-h-[30rem] w-full object-contain" />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {service.guide_notes && (
        <section className="mt-5 rounded-2xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-900">
          <h2 className="font-bold">Important notes</h2>
          <p className="mt-2 leading-relaxed whitespace-pre-line">{service.guide_notes}</p>
        </section>
      )}

      <button onClick={() => navigate(`/app/esevai/services/${service.id}?apply=1`)} className="mt-5 w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700">
        Apply Now
      </button>
    </div>
  )
}
