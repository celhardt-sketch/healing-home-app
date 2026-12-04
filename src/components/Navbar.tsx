import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Menu, X, LogOut, Settings } from 'lucide-react'
import { useState } from 'react'
import InstallAppModal from './InstallAppModal'

export default function Navbar() {
  const { isAuthenticated, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [showInstall, setShowInstall] = useState(false)

  return (
    <>
    <InstallAppModal open={showInstall} onClose={() => setShowInstall(false)} />
    <nav className="bg-white/90 backdrop-blur-sm border-b border-hairline sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-3">
          <img src="/logo.png" alt="The Healing Home Approach" className="h-14 w-auto" />
          <div>
            <p className="text-lg font-bold text-slate-blue leading-tight font-heading">
              The Healing Home Approach
            </p>
            <p className="text-[13px] leading-5 text-muted">by Elhardt Family Wellness</p>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="text-sm font-medium text-charcoal hover:text-slate-blue transition-colors">
                Dashboard
              </Link>
              <Link to="/account" aria-label="Account settings" title="Account settings" className="text-sm font-medium text-charcoal hover:text-slate-blue transition-colors">
                <Settings className="w-4 h-4" />
              </Link>
              <button
                onClick={() => { signOut(); navigate('/'); }}
                aria-label="Sign out"
                title="Sign out"
                className="text-sm font-medium text-charcoal hover:text-slate-blue transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => navigate('/disclaimer')}
                className="text-sm font-medium text-charcoal hover:text-slate-blue transition-colors"
              >
                Sign In
              </button>
              <Link
                to="/dashboard"
                className="btn-primary px-4"
              >
                Open App
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          className="md:hidden text-charcoal"
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-charcoal">Dashboard</Link>
              <Link to="/crisis" onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-slate-blue">First Aid</Link>
              <Link to="/scripts" onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-charcoal">Scripts Library</Link>
              <Link to="/learning" onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-charcoal">Learning Library</Link>
              <Link to="/family-plan" onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-charcoal">My Family Plan</Link>
              <Link to="/learning-plan" onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-charcoal">My Learning Plan</Link>
              <Link to="/account" onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-charcoal">Account Settings</Link>
              <button onClick={() => { setShowInstall(true); setMenuOpen(false); }} className="block text-sm font-medium text-charcoal">
                Install App
              </button>
              <button onClick={() => { signOut(); navigate('/'); setMenuOpen(false); }} className="block text-sm font-medium text-charcoal">
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button onClick={() => { navigate('/disclaimer'); setMenuOpen(false); }} className="block text-sm font-medium text-charcoal">
                Sign In
              </button>
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="block text-sm font-semibold text-slate-blue">
                Open App
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
    </>
  )
}
