// src/store/slices/authSlice.ts
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit"
import { api } from "@/utils/api"

type AuthState = {
  user: { email: string } | null
  token: string | null
  loading: boolean
  error: string | null
}

const initialState: AuthState = {
  user: null,
  token: null,
  loading: false,
  error: null,
}

// Helpers
const extractError = (err: any, fallback: string) => {
  const d = err?.response?.data
  if (!d) return fallback
  if (typeof d === "string") return d
  return d.detail || d.message || fallback
}

// Signup: POST /api/auth/signup  body: { email, password }
export const signup = createAsyncThunk(
  "auth/signup",
  async (payload: { name: string; email: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await api.post("/api/auth/signup", payload)
      return res.data
    } catch (err: any) {
      const d = err?.response?.data
      const msg =
        (typeof d === "string" && d) ||
        d?.detail ||
        d?.message ||
        "Signup failed"
      return rejectWithValue(msg)
    }
  }
)

// Login: POST /api/auth/signin  body: { email, password }
// Expecting response to include a token and possibly user info.
// Adjust token/email extraction below once exact schema is confirmed.
export const login = createAsyncThunk(
  "auth/login",
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await api.post("/api/auth/signin", payload)
      return res.data // expected to include token/user info
    } catch (err: any) {
      return rejectWithValue(extractError(err, "Login failed"))
    }
  }
)

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      state.user = null
      state.token = null
      state.error = null
      localStorage.removeItem("token")
      localStorage.removeItem("userEmail")
    },
    setCredentials(
      state,
      action: { payload: { user: { email: string } | null; token: string | null } }
    ) {
      state.user = action.payload.user
      state.token = action.payload.token
      if (action.payload.token) localStorage.setItem("token", action.payload.token)
      if (action.payload.user?.email) localStorage.setItem("userEmail", action.payload.user.email)
    },
    rehydrateFromStorage(state) {
      const token = localStorage.getItem("token")
      const email = localStorage.getItem("userEmail")
      if (token) state.token = token
      if (email) state.user = { email }
    },
  },
  extraReducers: (builder) => {
    // signup
    builder.addCase(signup.pending, (state) => {
      state.loading = true
      state.error = null
    })
    builder.addCase(signup.fulfilled, (state, action) => {
      state.loading = false
      // Typically you do NOT log in on signup automatically.
      // Keep user/token null unless your backend returns and you want auto-login.
      // If you want to auto-login on signup, uncomment and adapt:
      // const data: any = action.payload
      // state.user = data.user ?? (data.email ? { email: data.email } : null)
      // state.token = data.token ?? data.access ?? null
    })
    builder.addCase(signup.rejected, (state, action) => {
      state.loading = false
      state.error = (action.payload as string) || "Signup failed"
    })

    // login
    builder.addCase(login.pending, (state) => {
      state.loading = true
      state.error = null
    })
    builder.addCase(login.fulfilled, (state, action) => {
      state.loading = false
      const data: any = action.payload
      // Try common token fields first; adjust when you share the exact response:
      const token: string | null = data?.token ?? data?.access ?? null
      // Prefer nested user.email if present, else top-level email, else null:
      const email: string | null = data?.user?.email ?? data?.email ?? null

      state.token = token
      state.user = email ? { email } : null

      if (token) localStorage.setItem("token", token)
      if (email) localStorage.setItem("userEmail", email)
    })
    builder.addCase(login.rejected, (state, action) => {
      state.loading = false
      state.error = (action.payload as string) || "Login failed"
    })
  },
})


export const { logout, setCredentials, rehydrateFromStorage } = authSlice.actions
export default authSlice.reducer
