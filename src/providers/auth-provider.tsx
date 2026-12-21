/* oxlint-disable react/only-export-components */
import type { Session, User } from '@supabase/supabase-js'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client'
import type { AppRole, Profile } from '@/types/auth'

const RECOVERY_KEY = 'tutorconnect:password-recovery'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured'

type AuthState = {
  status: AuthStatus
  session: Session | null
  user: User | null
  profile: Profile | null
  role: AppRole | null
  error: string | null
  isRecovery: boolean
}

type SignOutOptions = {
  /** Defaults to this browser only. Password recovery uses `global`. */
  scope?: 'global' | 'local' | 'others'
}

type AuthContextValue = AuthState & {
  isEmailVerified: boolean
  isActive: boolean
  refreshProfile: () => Promise<void>
  /** Re-reads the signed-in user from the auth server (not the local token). */
  refreshUser: () => Promise<void>
  signOut: (options?: SignOutOptions) => Promise<void>
  markRecoveryComplete: () => void
}

const initialState: AuthState = {
  status: isSupabaseConfigured ? 'loading' : 'unconfigured',
  session: null,
  user: null,
  profile: null,
  role: null,
  error: null,
  isRecovery: false,
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readRecoveryFlag() {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(RECOVERY_KEY) === '1'
  } catch {
    return false
  }
}

function writeRecoveryFlag(value: boolean) {
  if (typeof window === 'undefined') return
  try {
    if (value) {
      window.sessionStorage.setItem(RECOVERY_KEY, '1')
    } else {
      window.sessionStorage.removeItem(RECOVERY_KEY)
    }
  } catch {
    // sessionStorage can be unavailable in hardened browser modes.
  }
}

function isEmailVerified(user: User | null) {
  return Boolean(user?.email_confirmed_at || user?.confirmed_at)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => ({
    ...initialState,
    isRecovery: readRecoveryFlag(),
  }))
  const requestIdRef = useRef(0)

  const clearSession = useCallback((isRecovery = readRecoveryFlag()) => {
    requestIdRef.current += 1
    setState({
      status: 'unauthenticated',
      session: null,
      user: null,
      profile: null,
      role: null,
      error: null,
      isRecovery,
    })
  }, [])

  const loadProfile = useCallback(
    async (user: User | null, session: Session | null, options?: { silent?: boolean }) => {
      const requestId = ++requestIdRef.current

      if (!user) {
        clearSession()
        return
      }

      if (!options?.silent) {
        setState((previous) => ({
          ...previous,
          status: 'loading',
          session,
          user,
          error: null,
        }))
      }

      try {
        const supabase = getSupabaseClient()
        const [profileResult, roleResult] = await Promise.all([
          supabase
            .from('profiles')
            .select(
              'id, full_name, avatar_url, preferred_language, timezone, city, area, account_status, onboarding_completed_at, created_at, updated_at',
            )
            .eq('id', user.id)
            .maybeSingle(),
          supabase.from('user_roles').select('role').eq('user_id', user.id).maybeSingle(),
        ])

        if (requestId !== requestIdRef.current) return

        if (profileResult.error || roleResult.error) {
          if (import.meta.env.DEV) {
            console.error(
              'Could not load the signed-in profile.',
              profileResult.error ?? roleResult.error,
            )
          }

          setState((previous) => ({
            ...previous,
            status: 'authenticated',
            session,
            user,
            profile: null,
            role: null,
            error: 'Your account profile could not be loaded. Refresh the page or contact support once a monitored address is published.',
          }))
          return
        }

        const profile = profileResult.data as Profile | null
        const role = (roleResult.data as { role: AppRole } | null)?.role ?? null

        if (!profile || !role) {
          setState((previous) => ({
            ...previous,
            status: 'authenticated',
            session,
            user,
            profile: null,
            role: null,
            error: 'Your account is missing its profile or role. An administrator needs to repair the account before it can be used.',
          }))
          return
        }

        setState((previous) => ({
          ...previous,
          status: 'authenticated',
          session,
          user,
          profile,
          role,
          error: null,
        }))
      } catch (error) {
        if (requestId !== requestIdRef.current) return
        if (import.meta.env.DEV) {
          console.error('Could not reach the account service.', error)
        }

        setState((previous) => ({
          ...previous,
          status: 'authenticated',
          session,
          user,
          profile: null,
          role: null,
          error: 'The account service could not be reached. Check your connection, then try again.',
        }))
      }
    },
    [clearSession],
  )

  useEffect(() => {
    if (!isSupabaseConfigured) return

    const supabase = getSupabaseClient()
    let active = true

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        void loadProfile(data.session?.user ?? null, data.session)
      })
      .catch(() => {
        if (active) clearSession()
      })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return

      if (event === 'PASSWORD_RECOVERY') {
        writeRecoveryFlag(true)
        setState((previous) => ({ ...previous, isRecovery: true }))
      }

      if (event === 'SIGNED_OUT') {
        clearSession()
        return
      }

      if (event === 'TOKEN_REFRESHED') {
        setState((previous) => (previous.user ? { ...previous, session } : previous))
        return
      }

      if (event === 'INITIAL_SESSION') return

      if (!session?.user) {
        clearSession()
        return
      }

      // Surface the session immediately so route guards do not bounce a user
      // who just signed in, then fetch the profile outside the callback.
      if (event !== 'USER_UPDATED') {
        setState((previous) => ({
          ...previous,
          status: 'loading',
          session,
          user: session.user,
          error: null,
        }))
      }

      // Avoid awaiting Supabase calls inside the auth callback. The callback
      // itself is synchronous by design; the profile fetch happens next tick.
      window.setTimeout(() => {
        if (active) {
          void loadProfile(session.user, session, { silent: event === 'USER_UPDATED' })
        }
      }, 0)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [clearSession, loadProfile])

  const signOut = useCallback(
    async (options?: SignOutOptions) => {
      if (!isSupabaseConfigured) return

      try {
        const supabase = getSupabaseClient()
        // A normal sign-out affects this browser only. Password recovery asks
        // for `global` explicitly so other devices are revoked after a reset.
        const { error } = await supabase.auth.signOut({
          scope: options?.scope ?? 'local',
        })
        if (error) throw error
      } finally {
        clearSession()
      }
    },
    [clearSession],
  )

  const refreshProfile = useCallback(async () => {
    if (!state.user) return
    await loadProfile(state.user, state.session, { silent: true })
  }, [loadProfile, state.session, state.user])

  /**
   * The local session token keeps the user snapshot from sign-in time. When the
   * address is confirmed from another device, only the auth server knows about
   * it, so verification screens poll this to pick up the change.
   */
  const refreshUser = useCallback(async () => {
    if (!isSupabaseConfigured) return

    try {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase.auth.getUser()
      if (error || !data.user) return

      setState((previous) => {
        if (!previous.user) return previous
        const session = previous.session
          ? { ...previous.session, user: data.user }
          : previous.session

        return { ...previous, session, user: data.user }
      })
    } catch {
      // A transient network failure should not disturb the verification screen.
    }
  }, [])

  const markRecoveryComplete = useCallback(() => {
    writeRecoveryFlag(false)
    setState((previous) => ({ ...previous, isRecovery: false }))
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      isEmailVerified: isEmailVerified(state.user),
      isActive: state.profile?.account_status === 'active',
      refreshProfile,
      refreshUser,
      signOut,
      markRecoveryComplete,
    }),
    [markRecoveryComplete, refreshProfile, refreshUser, signOut, state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }
  return context
}
