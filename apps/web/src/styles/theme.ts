import { createTheme } from '@mui/material'

export const theme = createTheme({
  palette: {
    primary: { main: '#08745e' },
    background: { default: '#f4f7f8' },
    text: { primary: '#132c40' },
  },

  shape: { borderRadius: 10 },

  typography: {
    fontFamily: '"Mulish", "Segoe UI", system-ui, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },

  components: {
    MuiSkeleton: {
      styleOverrides: {
        root: { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiTextField: { defaultProps: { size: 'small' } },
  },
})
