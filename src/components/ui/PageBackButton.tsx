import React from 'react'
import { useNavigate } from 'react-router-dom'
import { IconButton, Tooltip } from '@mui/material'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'

interface PageBackButtonProps {
  to: string
  inverse?: boolean
}

export const PageBackButton: React.FC<PageBackButtonProps> = ({ to, inverse = false }) => {
  const navigate = useNavigate()

  return (
    <Tooltip title="Go back">
      <IconButton
        onClick={() => navigate(to)}
        aria-label="Go back"
        sx={{
          width: 40,
          height: 40,
          flexShrink: 0,
          color: inverse ? '#fff' : '#2563eb',
          bgcolor: inverse ? 'rgba(255,255,255,0.14)' : '#fff',
          border: inverse ? '1px solid rgba(255,255,255,0.35)' : '1px solid #dbeafe',
          '&:hover': { bgcolor: inverse ? 'rgba(255,255,255,0.24)' : '#eff6ff' },
        }}
      >
        <ArrowBackRoundedIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}