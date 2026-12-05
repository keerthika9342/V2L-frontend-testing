import api from './axios'

export const esevaiApi = {
  // Public catalog
  getServices: (params?: object) => api.get('/esevai/services/', { params: { active_only: 1, ...params } }),
  getService: (id: number) => api.get(`/esevai/services/${id}/`),

  // Applications — applicant side
  getApplications: (params?: object) => api.get('/esevai/applications/', { params }),
  getApplication: (id: number) => api.get(`/esevai/applications/${id}/`),
  createApplication: (service: number, overrides?: object) =>
    api.post('/esevai/applications/create/', { service, ...overrides }),
  updateApplication: (id: number, data: object) => api.patch(`/esevai/applications/${id}/update/`, data),
  deleteApplication: (id: number) => api.delete(`/esevai/applications/${id}/`),
  submitApplication: (id: number) => api.post(`/esevai/applications/${id}/submit/`),
  getTimeline: (id: number) => api.get(`/esevai/applications/${id}/timeline/`),
  download: (id: number) => api.get(`/esevai/applications/${id}/download/`, { responseType: 'blob' }),
  downloadFile: (
    kind: 'document' | 'payment' | 'signature' | 'final_document',
    id: number,
    opts: { downloadFormat: 'original' | 'pdf' | 'png' | 'jpg'; quality?: number; width?: number; height?: number },
  ) =>
    api.get(`/esevai/files/${kind}/${id}/`, {
      params: { download_format: opts.downloadFormat, quality: opts.quality, width: opts.width, height: opts.height },
      responseType: 'blob',
    }),
  previewFileSize: (
    kind: 'document' | 'payment' | 'signature' | 'final_document',
    id: number,
    opts: { downloadFormat: 'original' | 'pdf' | 'png' | 'jpg'; quality?: number; width?: number; height?: number },
  ) =>
    api.get<{ estimated_size_bytes: number | null }>(`/esevai/files/${kind}/${id}/`, {
      params: { download_format: opts.downloadFormat, quality: opts.quality, width: opts.width, height: opts.height, preview: 1 },
    }),

  // Documents
  uploadDocument: (appId: number, docId: number, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post(`/esevai/applications/${appId}/documents/${docId}/upload/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  // Signature
  uploadSignature: (appId: number, blob: Blob) => {
    const fd = new FormData()
    fd.append('signature_image', blob, 'signature.png')
    return api.post(`/esevai/applications/${appId}/signature/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  getSignature: (appId: number) => api.get(`/esevai/applications/${appId}/signature/`),

  // Payment
  uploadPaymentScreenshot: (appId: number, file: File) => {
    const fd = new FormData()
    fd.append('payment_screenshot', file)
    return api.post(`/esevai/applications/${appId}/payment/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  // Member/processing actions (visible to member role in shared pages)
  verifyDocument: (appId: number, docId: number, data: object) =>
    api.post(`/esevai/applications/${appId}/documents/${docId}/verify/`, data),
  verifyPayment: (appId: number, data: object) =>
    api.post(`/esevai/applications/${appId}/payment/verify/`, data),
  requestDocuments: (appId: number, note: string) =>
    api.post(`/esevai/applications/${appId}/request-documents/`, { note }),
  updateStatus: (appId: number, data: { status: string; remarks?: string }) =>
    api.post(`/esevai/applications/${appId}/status/`, data),
  reject: (appId: number, rejection_reason: string) =>
    api.post(`/esevai/applications/${appId}/reject/`, { rejection_reason }),
  approve: (appId: number) => api.post(`/esevai/applications/${appId}/approve/`),
  complete: (appId: number, data: FormData) =>
    api.post(`/esevai/applications/${appId}/complete/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
}
