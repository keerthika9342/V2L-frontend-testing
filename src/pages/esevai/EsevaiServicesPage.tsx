import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { esevaiApi } from '../../api/esevai'
import type { ESevaiService } from '../../types'
import { Search, Clock, IndianRupee, FileText, ArrowRight } from 'lucide-react'
import { PageBackButton } from '../../components/ui/PageBackButton'

export const EsevaiServicesPage: React.FC = () => {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['esevai-services-public', search],
    queryFn: () => esevaiApi.getServices(search ? { search } : {}).then(r => r.data),
  })

  const services: ESevaiService[] = data?.results ?? data ?? []

  return (
    <div>
      <div className="mb-6 flex items-start gap-3">
        <PageBackButton to="/app/dashboard" />
        <div>
          <h1 className="text-2xl font-bold text-slate-800">E-Sevai</h1>
          <p className="text-sm text-slate-500 mt-1">
            Get help with government-service applications, ID updates, and certificates — all in one place.
          </p>
        </div>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search services (e.g. Aadhaar, Birth Certificate)..."
          className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-48 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
          <FileText size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500 font-medium">No services available right now</p>
          <p className="text-sm text-slate-400">Please check back later or contact your area admin.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map(svc => (
            <div key={svc.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
              <div>
                {svc.service_image_url && (
                  <img src={svc.service_image_url} alt="" className="mb-4 h-36 w-full rounded-xl object-cover" />
                )}
                <span className="inline-block text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full mb-2">
                  {svc.category_name}
                </span>
                <h3 className="font-bold text-slate-800 leading-snug">{svc.name}</h3>
                <p className="text-sm text-slate-500 mt-1.5 line-clamp-2">
                  {svc.short_description || svc.description || 'No description provided.'}
                </p>
                <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <IndianRupee size={12} /> {svc.payment_required ? `₹${svc.service_fee}` : 'Free'}
                  </span>
                  {svc.processing_time && (
                    <span className="flex items-center gap-1"><Clock size={12} /> {svc.processing_time}</span>
                  )}
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => navigate(`/app/esevai/services/${svc.id}`)}
                  className="flex-1 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg py-2 hover:bg-slate-50"
                >
                  View Details
                </button>
                <button
                  onClick={() => navigate(`/app/esevai/services/${svc.id}?apply=1`)}
                  className="flex-1 inline-flex items-center justify-center gap-1 text-sm font-medium text-white bg-blue-600 rounded-lg py-2 hover:bg-blue-700"
                >
                  Apply Now <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
