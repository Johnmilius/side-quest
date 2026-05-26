# TODO Later — Deferred Polish & Features

Items intentionally deferred. Do not forget to revisit.

---

## Feed

- **Realtime updates** — When a friend completes a quest, their card should slide into the feed without a page refresh. Currently uses manual refresh. Requires Supabase Realtime subscription + client component wrapper.
- **Optimistic reactions** — Emoji reactions currently do a full server action + page reload. Should update instantly client-side. Requires converting the reaction bar to a client component with optimistic UI.

---

## Notifications

- **Reaction notifications** — When someone reacts to your quest completion, you should get a notification (in-app + optionally push). The `notifications` table already exists in the DB. Needs: a trigger or server-side call that inserts a notification row on `reactions` insert, and a UI bell/indicator in `AppHeader` showing unread count.
- **Comment notifications** — Same pattern as reactions: notify the quest owner when a friend comments on their completion. Ships with M10 (Friend Comments).
- **Push notifications** — `push_subscriptions` table already exists. Wire up Web Push (via service worker) so reaction/comment notifications surface outside the app. Deferred until PWA (M7) is built.

---

## UI / Visual

- All UI components are functional placeholders. Full visual redesign pass planned once core features are complete.
