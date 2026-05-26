'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function addReaction(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const userQuestId = formData.get('userQuestId') as string
  const emoji = formData.get('emoji') as string

  const VALID_EMOJIS = ['🔥', '💪', '👏', '😂', '❤️']
  if (!userQuestId || !emoji || !VALID_EMOJIS.includes(emoji)) return

  const { data: existing } = await supabase
    .from('reactions')
    .select('id, emoji')
    .eq('user_quest_id', userQuestId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (existing) {
    if (existing.emoji === emoji) {
      await supabase.from('reactions').delete().eq('id', existing.id)
    } else {
      await supabase.from('reactions').update({ emoji }).eq('id', existing.id)
    }
  } else {
    await supabase.from('reactions').insert({
      user_quest_id: userQuestId,
      user_id: user.id,
      emoji,
    })
  }

  revalidatePath('/feed')
}
