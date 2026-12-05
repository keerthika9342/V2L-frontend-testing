import api from './axios'

export const geoApi = {
  // Countries
  getCountries: () => api.get('/geo/countries/'),
  createCountry: (data: object) => api.post('/geo/countries/', data),
  updateCountry: (id: number, data: object) => api.patch(`/geo/countries/${id}/`, data),
  deleteCountry: (id: number) => api.delete(`/geo/countries/${id}/`),

  // States
  getStates: (countryId?: number) =>
    api.get('/geo/states/', { params: countryId ? { country: countryId } : {} }),
  createState: (data: object) => api.post('/geo/states/', data),
  updateState: (id: number, data: object) => api.patch(`/geo/states/${id}/`, data),
  deleteState: (id: number) => api.delete(`/geo/states/${id}/`),

  // Districts
  getDistricts: (stateId?: number) =>
    api.get('/geo/districts/', { params: stateId ? { state: stateId } : {} }),
  createDistrict: (data: object) => api.post('/geo/districts/', data),
  updateDistrict: (id: number, data: object) => api.patch(`/geo/districts/${id}/`, data),
  deleteDistrict: (id: number) => api.delete(`/geo/districts/${id}/`),

  // Tamil Nadu cricket hierarchy
  getCricketZones: () => api.get('/geo/cricket-zones/'),
  createCricketZone: (data: object) => api.post('/geo/cricket-zones/', data),
  updateCricketZone: (id: number, data: object) => api.patch(`/geo/cricket-zones/${id}/`, data),
  deleteCricketZone: (id: number) => api.delete(`/geo/cricket-zones/${id}/`),

  getRevenueDivisions: (params?: Record<string, string | number>) => api.get('/geo/revenue-divisions/', { params }),
  createRevenueDivision: (data: object) => api.post('/geo/revenue-divisions/', data),
  updateRevenueDivision: (id: number, data: object) => api.patch(`/geo/revenue-divisions/${id}/`, data),
  deleteRevenueDivision: (id: number) => api.delete(`/geo/revenue-divisions/${id}/`),

  getTaluks: (params?: Record<string, string | number>) => api.get('/geo/taluks/', { params }),
  createTaluk: (data: object) => api.post('/geo/taluks/', data),
  updateTaluk: (id: number, data: object) => api.patch(`/geo/taluks/${id}/`, data),
  deleteTaluk: (id: number) => api.delete(`/geo/taluks/${id}/`),

  getVillages: (params?: Record<string, string | number>) => api.get('/geo/villages/', { params }),
  createVillage: (data: object) => api.post('/geo/villages/', data),
  updateVillage: (id: number, data: object) => api.patch(`/geo/villages/${id}/`, data),
  deleteVillage: (id: number) => api.delete(`/geo/villages/${id}/`),

  // Areas
  getAreas: (params?: Record<string, string | number>) =>
    api.get('/geo/areas/', { params }),
  createArea: (data: object) => api.post('/geo/areas/', data),
  updateArea: (id: number, data: object) => api.patch(`/geo/areas/${id}/`, data),
  deleteArea: (id: number) => api.delete(`/geo/areas/${id}/`),
}
