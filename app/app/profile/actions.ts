'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const username = (formData.get('username') as string).trim()

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    redirect('/profile/edit?error=' + encodeURIComponent('Username must be 3–20 characters: letters, numbers, underscores only.'))
  }

  const { count } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .ilike('username', username)
    .neq('id', user.id)

  if (count && count > 0) {
    redirect('/profile/edit?error=' + encodeURIComponent('That username is already taken.'))
  }

  const { error } = await supabase
    .from('profiles')
    .update({ username, updated_at: new Date().toISOString() })
    .eq('id', user.id)

  if (error) {
    redirect('/profile/edit?error=' + encodeURIComponent(error.message))
  }

  revalidatePath('/profile')
  redirect('/profile')
}
