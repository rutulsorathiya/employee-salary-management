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
    MuiSelect: { defaultProps: { size: 'small' } },

    MuiMenu: {
      styleOverrides: {
        paper: {
          border: '1px solid #dce4e8',
          boxShadow: '0 8px 28px rgba(19, 44, 64, 0.14)',
          maxHeight: 'min(360px, calc(100dvh - 32px))',
        },
        list: { padding: 4 },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: '0.9375rem',
          paddingInline: 12,
          minHeight: 42,
          borderRadius: 6,
          '&:hover': { backgroundColor: '#f0f6f5' },
          '&.Mui-selected': { color: '#08634f', backgroundColor: '#e1f3ed', fontWeight: 700 },
          '&.Mui-selected:hover': { backgroundColor: '#d4ede5' },
          '&.Mui-focusVisible': { outline: '2px solid #08745e', outlineOffset: -2 },
        },
      },
    },

    MuiSkeleton: {
      styleOverrides: {
        root: { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiTextField: { defaultProps: { size: 'small' } },
  },
})
