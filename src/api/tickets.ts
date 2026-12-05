import api from './axios'

export const ticketsApi = {
  list: (params?: object) => api.get('/tickets/', { params }),
  detail: (id: number) => api.get(`/tickets/${id}/`),
  create: (data: FormData) =>
    api.post('/tickets/create/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  publish: (id: number) => api.post(`/tickets/${id}/publish/`),
  reject: (id: number, rejection_reason: string) =>
    api.post(`/tickets/${id}/reject/`, { rejection_reason }),
  getMemberRequests: (ticketId: number) =>
    api.get(`/tickets/${ticketId}/member-requests/`),
  selectMember: (ticketId: number, member_request_id: number) =>
    api.post(`/tickets/${ticketId}/select-member/`, { member_request_id }),
  approveResolution: (id: number, data: object) =>
    api.post(`/tickets/${id}/approve-resolution/`, data),
  respondExtension: (extId: number, data: object) =>
    api.post(`/tickets/extension/${extId}/respond/`, data),
  respondWithdrawal: (wId: number, data: object) =>
    api.post(`/tickets/withdrawal/${wId}/respond/`, data),
}

export const ticketUserApi = {
  requestTicket: (id: number) => api.post(`/tickets/${id}/request/`),
  claimTicket: (id: number) => api.post(`/tickets/${id}/claim/`),
  withdrawGeneral: (id: number) => api.post(`/tickets/${id}/withdraw-general/`),
  submitResolution: (id: number, data: FormData) =>
    api.post(`/tickets/${id}/resolve/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  requestExtension: (id: number, data: object) => api.post(`/tickets/${id}/request-extension/`, data),
  requestWithdrawal: (id: number, data: object) => api.post(`/tickets/${id}/withdraw/`, data),
  respondWithdrawal: (wId: number, data: object) => api.post(`/tickets/withdrawal/${wId}/respond/`, data),
  respondExtension: (extId: number, data: object) => api.post(`/tickets/extension/${extId}/respond/`, data),
}

export const progressApi = {
  list: (ticketId: number) => api.get(`/hierarchy/tickets/${ticketId}/progress/`),
  post: (ticketId: number, data: FormData) =>
    api.post(`/hierarchy/tickets/${ticketId}/progress/`, data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
}

export const promotionApi = {
  check: () => api.get('/hierarchy/promotion/check/'),
  request: (data: object) => api.post('/hierarchy/promotion/request/', data),
  list: () => api.get('/hierarchy/promotion/requests/'),
  approve: (id: number) => api.post(`/hierarchy/promotion/${id}/approve/`),
  reject: (id: number, reason: string) =>
    api.post(`/hierarchy/promotion/${id}/reject/`, { rejection_reason: reason }),
  myProfile: () => api.get('/hierarchy/my-profile/'),
  myPermissions: () => api.get('/hierarchy/my-permissions/'),
}