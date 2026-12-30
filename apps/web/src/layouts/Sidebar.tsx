import { useState } from 'react'
import { Drawer, IconButton, Tooltip, useMediaQuery } from '@mui/material'
import { ChartColumn, Layers, LayoutDashboard, LogOut, Menu, Users, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import type { CurrentUser } from '../types/auth'

const destinations = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: ChartColumn },
]

type SidebarProps = {
  desktop: boolean
  user: CurrentUser
  onSignOut: () => Promise<void>
}

function Brand() {
  return (
    <strong className="brand">
      <Layers aria-hidden="true" />
      Salaries
    </strong>
  )
}

export function Sidebar({ desktop, user, onSignOut }: SidebarProps) {
  const [open, setOpen] = useState(desktop)
  const compact = desktop && !open
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  const toggleLabel = compact ? 'Expand sidebar' : 'Collapse sidebar'

  const navigation = (
    <nav
      className={compact ? 'sidebar compact' : 'sidebar'}
      aria-label="Main navigation"
      id="main-navigation"
    >
      <div className="sidebar-heading">
        <Brand />
        <IconButton
          disableRipple={reduceMotion}
          color="inherit"
          aria-label={desktop ? toggleLabel : 'Close navigation'}
          aria-expanded={desktop ? open : undefined}
          onClick={() => setOpen(!open)}
        >
          {desktop ? <Menu /> : <X />}
        </IconButton>
      </div>

      <div className="sidebar-links">
        {destinations.map(({ to, label, icon: Icon }) => (
          <Tooltip key={to} title={compact ? label : ''} placement="right">
            <NavLink
              to={to}
              aria-label={label}
              onClick={() => {
                if (!desktop) setOpen(false)
              }}
            >
              <Icon size={20} aria-hidden="true" />
              <span className="sidebar-label">{label}</span>
            </NavLink>
          </Tooltip>
        ))}
      </div>

      <div className="sidebar-account">
        <div className="sidebar-user" title={user.email}>
          <span className="initials" aria-hidden="true">
            {initials}
          </span>
          <div className="sidebar-label">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
        </div>
        <Tooltip title={compact ? 'Sign out' : ''} placement="right">
          <button type="button" aria-label="Sign out" onClick={onSignOut}>
            <LogOut size={19} aria-hidden="true" />
            <span className="sidebar-label">Sign out</span>
          </button>
        </Tooltip>
      </div>
    </nav>
  )

  if (desktop) return navigation

  return (
    <>
      <div className="mobile-bar">
        <IconButton
          disableRipple={reduceMotion}
          color="inherit"
          aria-label="Open navigation"
          aria-expanded={open}
          aria-controls={open ? 'main-navigation' : undefined}
          onClick={() => setOpen(true)}
        >
          <Menu />
        </IconButton>
        <Brand />
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        transitionDuration={reduceMotion ? 0 : { enter: 300, exit: 230 }}
        slotProps={{
          paper: { 'aria-label': 'Navigation menu' },
          transition: {
            easing: { enter: 'cubic-bezier(0.2, 0, 0, 1)', exit: 'cubic-bezier(0.4, 0, 0.8, 1)' },
          },
        }}
      >
        {navigation}
      </Drawer>
    </>
  )
}
