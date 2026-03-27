export interface UserInfo {
  id: string
  username: string
  email: string
  name: string
  role: string
  outletIds: string[]
  brandId: string | null
}

export interface AuthResponse {
  accessToken: string
  expiresAt: string
  user: UserInfo
}

export interface LoginRequest {
  username: string
  password: string
}
