import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert, Avatar, Box, Button, Card, CardContent, Container, Grid, Stack, TextField, Typography, Chip,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined'
import { createEvent } from '../../api/games'
import { EVENT_TYPES, sportMeta } from './sportMeta'

type Step = 'sport' | 'details'

export function CreateGamePage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('sport')
  const [form, setForm] = useState({
    name: '', event_type: '', event_date: '', event_time: '', venue: '', description: '',
    registration_start_date: '', registration_end_date: '', max_teams: '10',
  })
  const [banner, setBanner] = useState<File | null>(null)
  const [bannerPreview, setBannerPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const selected = sportMeta(form.event_type)

  const chooseSport = (type: string) => {
    setForm({ ...form, event_type: type })
    setStep('details')
  }

  const handleBanner = (file: File | null) => {
    setBanner(file)
    setBannerPreview(file ? URL.createObjectURL(file) : null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (form.registration_end_date && form.event_date && form.registration_end_date > form.event_date) {
        setError('Registration must close on or before the event date.')
        setLoading(false)
        return
      }
      let event
      if (banner) {
        const fd = new FormData()
        Object.entries(form).forEach(([k, v]) => fd.append(k, v))
        fd.append('banner', banner)
        event = await createEvent(fd)
      } else {
        event = await createEvent({ ...form, max_teams: Number(form.max_teams) })
      }
      navigate(`/app/games/${event.id}`)
    } catch (err: any) {
      const responseData = err?.response?.data
      if (responseData && typeof responseData === 'object') {
        const messages = Object.entries(responseData)
          .flatMap(([, value]) => {
            if (Array.isArray(value)) return value
            if (value && typeof value === 'object') return [JSON.stringify(value)]
            return [value]
          })
          .filter(Boolean)
        setError(messages.join(' ') || responseData?.detail || 'Unable to create event.')
      } else {
        setError(err?.response?.data?.detail || 'Unable to create event.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="md">
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => (step === 'details' ? setStep('sport') : navigate(-1))}
          sx={{ mb: 2, color: '#475569' }}
        >
          Back
        </Button>


        {step === 'sport' ? (
          // Step 1 — pick a game before anything else. Nothing about the
          // event itself is asked until a sport is tapped.
          <Card sx={{ borderRadius: 3, boxShadow: '0 14px 36px rgba(15, 23, 42, 0.12)', border: '1px solid #e2e8f0' }}>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
                <Avatar sx={{ width: 48, height: 48, bgcolor: '#0ea5e9' }}><EmojiEventsOutlinedIcon /></Avatar>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>Choose a Game</Typography>
                  <Typography color="text.secondary" variant="body2">Pick the sport for this event — you'll fill in the details next.</Typography>
                </Box>
              </Stack>

              <Grid container spacing={2}>
                {EVENT_TYPES.map(type => {
                  const meta = sportMeta(type)
                  const Icon = meta.icon
                  return (
                    <Grid size={{ xs: 6, sm: 4 }} key={type}>
                      <Box
                        onClick={() => chooseSport(type)}
                        sx={{
                          cursor: 'pointer', borderRadius: 3, p: 2.5, textAlign: 'center',
                          border: '1.5px solid #e2e8f0', bgcolor: '#fff', transition: 'all .15s',
                          '&:hover': { borderColor: meta.color, bgcolor: `${meta.color}0c`, transform: 'translateY(-2px)' },
                        }}
                      >
                        <Icon sx={{ color: meta.color, fontSize: 36, mb: 0.5 }} />
                        <Typography sx={{ fontWeight: 700 }}>{type}</Typography>
                        <Typography variant="caption" color="text.secondary">{meta.teamSize} players/team</Typography>
                      </Box>
                    </Grid>
                  )
                })}
              </Grid>
            </CardContent>
          </Card>
        ) : (
          // Step 2 — the normal event details, now that a sport is set.
          <Card sx={{ borderRadius: 3, boxShadow: '0 14px 36px rgba(15, 23, 42, 0.12)', border: '1px solid #e2e8f0' }}>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
                <Avatar sx={{ width: 48, height: 48, bgcolor: selected.color }}>
                  <selected.icon />
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>Create Event</Typography>
                  <Typography color="text.secondary" variant="body2">Step 1 of 5 — set up the tournament, then create your team.</Typography>
                </Box>
                <Chip
                  label={`Change game`}
                  onClick={() => setStep('sport')}
                  variant="outlined"
                  sx={{ fontWeight: 600, borderColor: selected.color, color: selected.color }}
                />
              </Stack>

              {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}

              <Box component="form" onSubmit={handleSubmit} encType="multipart/form-data">
                <Stack spacing={3}>
                  <Alert severity="info" icon={<selected.icon fontSize="inherit" />}>
                    <strong>{form.event_type}</strong> selected — each team registered for this event will need exactly <strong>{selected.teamSize} players</strong>.
                  </Alert>

                  <TextField label="Event Name" required fullWidth value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  <TextField label="Event Description" multiline minRows={3} fullWidth value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />

                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField label="Event Date" type="date" required fullWidth slotProps={{ inputLabel: { shrink: true } }} value={form.event_date} onChange={e => setForm({ ...form, event_date: e.target.value })} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField label="Event Time" type="time" required fullWidth slotProps={{ inputLabel: { shrink: true } }} value={form.event_time} onChange={e => setForm({ ...form, event_time: e.target.value })} />
                    </Grid>
                  </Grid>

                  <TextField label="Venue" required fullWidth value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />

                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField label="Registration Start Date" type="date" required fullWidth slotProps={{ inputLabel: { shrink: true } }} value={form.registration_start_date} onChange={e => setForm({ ...form, registration_start_date: e.target.value })} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField label="Registration End Date" type="date" required fullWidth slotProps={{ inputLabel: { shrink: true } }} value={form.registration_end_date} onChange={e => setForm({ ...form, registration_end_date: e.target.value })} />
                    </Grid>
                  </Grid>

                  <TextField label="Maximum Number of Teams" type="number" required fullWidth value={form.max_teams} onChange={e => setForm({ ...form, max_teams: e.target.value })} />

                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>Event Banner (optional)</Typography>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 96, height: 64, borderRadius: 2, overflow: 'hidden', bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0' }}>
                        {bannerPreview ? <img src={bannerPreview} alt="Banner preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ImageOutlinedIcon sx={{ color: '#94a3b8' }} />}
                      </Box>
                      <Button variant="outlined" component="label">
                        {banner ? banner.name : 'Upload Banner'}
                        <input hidden type="file" accept="image/*" onChange={e => handleBanner(e.target.files?.[0] ?? null)} />
                      </Button>
                    </Stack>
                  </Box>

                  <Button type="submit" variant="contained" size="large" disabled={loading} sx={{ py: 1.3, fontWeight: 700 }}>
                    {loading ? 'Creating...' : 'Create Event →'}
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        )}
      </Container>
    </Box>
  )
}
