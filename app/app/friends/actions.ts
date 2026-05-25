'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function sendFriendRequest(addresseeId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('friendships').insert({
    requester_id: user.id,
    addressee_id: addresseeId,
  })

  if (error) return { error: error.message }
  revalidatePath('/friends')
}

export async function acceptRequest(friendshipId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('friendships')
    .update({ status: 'accepted', updated_at: new Date().toISOString() })
    .eq('id', friendshipId)

  if (error) return { error: error.message }
  revalidatePath('/friends')
}

export async function declineRequest(friendshipId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('id', friendshipId)

  if (error) return { error: error.message }
  revalidatePath('/friends')
}

export async function removeFriend(friendshipId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('id', friendshipId)

  if (error) return { error: error.message }
  revalidatePath('/friends')
}

export async function blockUser(friendshipId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('friendships')
    .update({ status: 'blocked', updated_at: new Date().toISOString() })
    .eq('id', friendshipId)

  if (error) return { error: error.message }
  revalidatePath('/friends')
}

export async function unblockUser(friendshipId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('id', friendshipId)

  if (error) return { error: error.message }
  revalidatePath('/friends')
}
