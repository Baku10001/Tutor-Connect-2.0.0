import { ImageOff } from 'lucide-react'

import { initials } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'

const sizeClasses = {
  sm: 'size-9 text-xs rounded-xl',
  md: 'size-12 text-sm rounded-2xl',
  lg: 'size-16 text-lg rounded-2xl',
  xl: 'size-24 text-2xl rounded-[1.75rem]',
} as const

type AvatarProps = {
  src?: string | null
  name?: string | null
  size?: keyof typeof sizeClasses
  className?: string
  imageClassName?: string
}

export function Avatar({ src, name, size = 'md', className, imageClassName }: AvatarProps) {
  return (
    <span
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden bg-brand-gradient font-display font-extrabold text-white shadow-soft',
        sizeClasses[size],
        className,
      )}
      aria-hidden={src ? undefined : 'true'}
    >
      {src ? (
        <img
          src={src}
          alt={name ? `${name}'s profile photo` : 'Profile photo'}
          loading="lazy"
          decoding="async"
          className={cn('size-full object-cover', imageClassName)}
        />
      ) : name ? (
        initials(name)
      ) : (
        <ImageOff className="size-4 opacity-70" aria-hidden="true" />
      )}
    </span>
  )
}
