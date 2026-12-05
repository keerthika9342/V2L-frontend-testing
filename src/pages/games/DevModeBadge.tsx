import React from 'react'
import { Chip, Tooltip } from '@mui/material'
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined'

/**
 * Shown wherever a squad-full requirement is being relaxed for testing
 * (Team Challenge Development/Test Mode — DEVELOPMENT_MODE on the
 * backend). Makes it unmistakable that "can challenge with 1 player" is
 * a temporary testing aid, not the real production rule.
 */
export function DevModeBadge({ sx }: { sx?: object }) {
  return (
    <Tooltip title="DEVELOPMENT_MODE is on — teams only need 1 player to challenge, for faster testing. Production always requires the full 15.">
      <Chip
        icon={<ScienceOutlinedIcon sx={{ fontSize: '15px !important' }} />}
        label="Development Mode"
        size="small"
        sx={{
          bgcolor: '#fef3c7',
          color: '#92400e',
          border: '1px solid #fde68a',
          fontWeight: 800,
          fontSize: '0.68rem',
          '& .MuiChip-icon': { color: '#b45309' },
          ...sx,
        }}
      />
    </Tooltip>
  )
}
