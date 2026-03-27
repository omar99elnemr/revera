import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { User, Lock, Save, Loader2, Shield, Calendar } from 'lucide-react'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'

interface ProfileData {
  id: string
  username: string
  name: string
  email: string
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
  roles: string[]
}

function useProfile() {
  return useQuery<ProfileData>({
    queryKey: ['auth', 'profile'],
    queryFn: async () => {
      const { data } = await api.get('/auth/profile')
      return data
    },
  })
}

function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: { name: string; email: string }) => {
      const res = await api.put('/auth/profile', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auth', 'profile'] })
      toast('success', 'Profile updated')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update profile'))
    },
  })
}

function useChangePassword() {
  return useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const res = await api.post('/auth/change-password', data)
      return res.data
    },
    onSuccess: () => {
      toast('success', 'Password changed successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to change password'))
    },
  })
}

const inputCls = 'w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none'

export function ProfilePage() {
  const { data: profile, isLoading } = useProfile()
  const updateMut = useUpdateProfile()
  const pwdMut = useChangePassword()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')

  useEffect(() => {
    if (profile) {
      setName(profile.name)
      setEmail(profile.email)
    }
  }, [profile])

  const handleSaveProfile = () => {
    updateMut.mutate({ name: name.trim(), email: email.trim() })
  }

  const handleChangePassword = () => {
    if (newPwd !== confirmPwd) {
      toast('error', 'Passwords do not match')
      return
    }
    if (newPwd.length < 6) {
      toast('error', 'Password must be at least 6 characters')
      return
    }
    pwdMut.mutate({ currentPassword: currentPwd, newPassword: newPwd }, {
      onSuccess: () => { setCurrentPwd(''); setNewPwd(''); setConfirmPwd('') },
    })
  }

  if (isLoading) {
    return <div className="flex items-center justify-center py-20"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">My Profile</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your account settings</p>
      </div>

      {/* Profile card */}
      <div className="rounded-xl bg-white border border-gray-200 shadow-sm p-6 mb-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center text-2xl font-bold text-orange-600">
            {profile?.name?.charAt(0) ?? '?'}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{profile?.name}</h2>
            <p className="text-sm text-gray-500">@{profile?.username}</p>
            <div className="flex items-center gap-2 mt-1">
              {profile?.roles.map(r => (
                <span key={r} className="inline-flex items-center gap-1 text-[10px] font-medium text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                  <Shield size={8} /> {r}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs text-gray-400 mb-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-1.5">
            <Calendar size={12} />
            Joined {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-EG', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
          </div>
          <div className="flex items-center gap-1.5">
            <User size={12} />
            Last login {profile?.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleDateString('en-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never'}
          </div>
        </div>

        {/* Edit profile */}
        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><User size={14} /> Edit Profile</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div className="flex justify-end">
          <button onClick={handleSaveProfile} disabled={updateMut.isPending} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {updateMut.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save Profile
          </button>
        </div>
      </div>

      {/* Change password */}
      <div className="rounded-xl bg-white border border-gray-200 shadow-sm p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><Lock size={14} /> Change Password</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">Current Password</label>
            <input type="password" value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">New Password</label>
              <input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">Confirm Password</label>
              <input type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} className={inputCls} />
            </div>
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <button onClick={handleChangePassword} disabled={pwdMut.isPending || !currentPwd || !newPwd} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-stone-700 hover:bg-stone-800 shadow-sm transition disabled:opacity-50">
            {pwdMut.isPending ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />} Change Password
          </button>
        </div>
      </div>
    </div>
  )
}
