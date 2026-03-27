import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore.ts'
import { extractError } from '@/lib/extractError.ts'
import { UtensilsCrossed, Eye, EyeOff, Loader2, LayoutGrid, Activity, UserCheck, BellRing } from 'lucide-react'

export function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
      navigate('/dashboard')
    } catch (err: unknown) {
      setError(extractError(err, 'Invalid username or password. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex bg-zinc-50/50">
      {/* Left side — Login Form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md bg-white p-8 sm:p-10 rounded-3xl shadow-xl shadow-zinc-200/50 border border-zinc-100">
          {/* Logo and Title */}
          <div className="flex flex-col items-center mb-10 text-center">
            <div className="bg-orange-500 p-4 rounded-2xl mb-5 shadow-lg shadow-orange-500/30">
              <UtensilsCrossed className="size-8 text-white" />
            </div>
            <h1 className="text-3xl font-semibold mb-2 tracking-tight text-zinc-900">
              Welcome to Reserva
            </h1>
            <p className="text-zinc-500">Sign in to your restaurant console</p>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-6 rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600 flex items-center gap-2">
              <div className="shrink-0 w-2 h-2 bg-red-500 rounded-full" />
              {error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-zinc-700 mb-1.5">
                Username
              </label>
              <input
                id="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-11 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm transition-colors focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none placeholder:text-zinc-400"
                placeholder="Enter your username"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-zinc-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 pr-11 text-sm transition-colors focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none placeholder:text-zinc-400"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center pt-1">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 text-orange-500 focus:ring-orange-500/20 cursor-pointer accent-orange-500"
                />
                <span className="text-sm text-zinc-600 group-hover:text-zinc-900 transition-colors">
                  Remember me
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-orange-500 text-white font-medium text-base shadow-md shadow-orange-500/20 hover:bg-orange-600 active:bg-orange-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="text-center text-xs text-zinc-400 mt-8">
            Demo: admin / Admin@123
          </p>
        </div>
      </div>

      {/* Right side — Branding / Image Panel */}
      <div className="relative hidden lg:flex flex-1 flex-col justify-end p-12 overflow-hidden">
        {/* Background image */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80"
            alt="Restaurant interior with warm lighting"
            className="object-cover w-full h-full"
          />
          <div className="absolute inset-0 bg-orange-950/55 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-orange-950/90 via-orange-900/40 to-transparent" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-lg text-white mt-auto pt-32 pb-8">
          <h2 className="text-4xl md:text-5xl font-semibold mb-6 tracking-tight drop-shadow-sm leading-tight">
            Elevate your dining experience.
          </h2>
          <p className="text-lg text-orange-50/90 mb-10 leading-relaxed font-light">
            Streamline operations with our comprehensive reservation management system.
            Track bookings, manage tables, and delight your guests — all in one place.
          </p>

          {/* Feature Highlights */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 shadow-xl shadow-black/10">
              <LayoutGrid className="size-5 text-orange-300 mb-3" />
              <div className="text-base font-semibold mb-1 text-white">Smart Table Management</div>
              <div className="text-xs text-orange-100/70">Visual floor plans with drag-and-drop seating</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 shadow-xl shadow-black/10">
              <Activity className="size-5 text-orange-300 mb-3" />
              <div className="text-base font-semibold mb-1 text-white">Live Availability</div>
              <div className="text-xs text-orange-100/70">Real-time pacing, shifts & capacity tracking</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 shadow-xl shadow-black/10">
              <UserCheck className="size-5 text-orange-300 mb-3" />
              <div className="text-base font-semibold mb-1 text-white">Guest Profiles</div>
              <div className="text-xs text-orange-100/70">Preferences, history, tags & dietary notes</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 shadow-xl shadow-black/10">
              <BellRing className="size-5 text-orange-300 mb-3" />
              <div className="text-base font-semibold mb-1 text-white">Instant Notifications</div>
              <div className="text-xs text-orange-100/70">SMS & email confirmations, automated alerts</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
