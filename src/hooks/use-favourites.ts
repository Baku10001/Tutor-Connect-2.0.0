import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { toMessage } from '@/lib/supabase/data'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/providers/auth-provider'
import { addFavourite, fetchFavouriteTutorIds, removeFavourite } from '@/services/marketplace'

export function useFavourites() {
  const { user, role, isEmailVerified } = useAuth()
  const queryClient = useQueryClient()
  const enabled = isSupabaseConfigured && Boolean(user) && role === 'student' && isEmailVerified

  const query = useQuery({
    queryKey: ['favourites', user?.id],
    queryFn: () => fetchFavouriteTutorIds(user!.id),
    enabled,
    staleTime: 60_000,
  })

  const mutation = useMutation({
    mutationFn: async ({ tutorId, next }: { tutorId: string; next: boolean }) => {
      if (!user) throw new Error('Sign in first.')
      if (next) {
        await addFavourite(user.id, tutorId)
      } else {
        await removeFavourite(user.id, tutorId)
      }
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['favourites'] })
      void queryClient.invalidateQueries({ queryKey: ['tutor-profile', variables.tutorId] })
      toast.success(variables.next ? 'Tutor saved to your favourites.' : 'Tutor removed from favourites.')
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update your favourites.')),
  })

  const favouriteIds = new Set(query.data ?? [])

  async function toggle(tutorId: string) {
    if (!user) {
      toast.error('Sign in as a student to save tutors.')
      return
    }
    if (role !== 'student') {
      toast.error('Favourites are available on student accounts.')
      return
    }
    await mutation.mutateAsync({ tutorId, next: !favouriteIds.has(tutorId) }).catch(() => undefined)
  }

  return {
    canFavourite: role === 'student',
    favouriteIds,
    isLoading: query.isLoading,
    toggle,
    isPending: mutation.isPending,
    pendingTutorId: mutation.variables?.tutorId ?? null,
  }
}
