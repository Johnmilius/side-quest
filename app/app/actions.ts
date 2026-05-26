'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function login(formData: FormData) {
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  })

  if (error) {
    redirect('/login?error=' + encodeURIComponent(error.message))
  }

  redirect('/')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const username = (formData.get('username') as string).trim()
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    redirect('/signup?error=' + encodeURIComponent('Username must be 3–20 characters: letters, numbers, underscores only.'))
  }

  const { count } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .ilike('username', username)

  if (count && count > 0) {
    redirect('/signup?error=' + encodeURIComponent('That username is already taken. Please choose another.'))
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } },
  })

  if (error) {
    redirect('/signup?error=' + encodeURIComponent(error.message))
  }

  redirect('/login?message=' + encodeURIComponent('Check your email to confirm your account'))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function completeQuest(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const userQuestId = formData.get('userQuestId') as string
  const proofText = (formData.get('proofText') as string) || null

  const { data: userQuest } = await supabase
    .from('user_quests')
    .select('id, quests(xp_reward, requires_proof)')
    .eq('id', userQuestId)
    .eq('user_id', user.id)
    .is('completed_at', null)
    .neq('validation_status', 'pending')
    .single()

  if (!userQuest) return

  const quest = userQuest.quests as unknown as { xp_reward: number; requires_proof: boolean } | null
  const xpReward = quest?.xp_reward ?? 10
  const requiresProof = quest?.requires_proof ?? false

  if (requiresProof) {
    await supabase
      .from('user_quests')
      .update({ validation_status: 'pending', proof_text: proofText })
      .eq('id', userQuestId)
    revalidatePath('/')
    return
  }

  await supabase
    .from('user_quests')
    .update({
      completed_at: new Date().toISOString(),
      proof_text: proofText,
      validation_status: 'approved',
    })
    .eq('id', userQuestId)

  const { data: profile } = await supabase
    .from('profiles')
    .select('xp, level, streak, longest_streak, last_quest_date')
    .eq('id', user.id)
    .single()

  const newXp = (profile?.xp ?? 0) + xpReward
  const newLevel = Math.floor(newXp / 100) + 1
  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
  const newStreak =
    profile?.last_quest_date === yesterday ? (profile?.streak ?? 0) + 1 : 1
  const newLongestStreak = Math.max(newStreak, profile?.longest_streak ?? 0)

  await supabase
    .from('profiles')
    .update({ xp: newXp, level: newLevel, streak: newStreak, longest_streak: newLongestStreak, last_quest_date: today })
    .eq('id', user.id)

  revalidatePath('/')
}
