# 🔖 Smart Bookmark App

A real-time bookmark management application built with **Next.js**, **Supabase**, and **Google OAuth**.  
Open multiple tabs to see real-time synchronization in action.

🌐 **Live Demo:**  
https://smart-bookmark-app-three-neon.vercel.app

---

## ✨ Features

- Google OAuth authentication
- Real-time bookmark updates across tabs
- Private, user-specific bookmarks
- Add and delete bookmarks
- Fully deployed on Vercel
- Built with TypeScript and Tailwind CSS

---

## 🚀 Local Setup

### Prerequisites
- Node.js (LTS)
- Supabase account
- Google Cloud account (for OAuth)

---

### Step 1: Install Dependencies

```bash
npm install
````

---

### Step 2: Supabase Setup

1. Go to [https://supabase.com](https://supabase.com)
2. Create a new project
3. Navigate to **Settings → API**
4. Copy:

   * **Project URL**
   * **anon public key**

---

### Step 3: Google OAuth Configuration

1. In Supabase Dashboard → **Authentication → Providers**
2. Enable **Google**
3. Paste **Client ID** and **Client Secret** from Google Cloud
4. Add redirect URLs:

   * Local:

     ```
     http://localhost:3000/auth/callback
     ```
   * Production:

     ```
     https://smart-bookmark-app-three-neon.vercel.app/auth/callback
     ```

---

### Step 4: Database Schema

In Supabase → **SQL Editor**, run:

```sql
create table bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  url text not null,
  created_at timestamp with time zone default now()
);

alter table bookmarks enable row level security;

create policy "Users read own bookmarks"
on bookmarks for select
using (auth.uid() = user_id);

create policy "Users insert own bookmarks"
on bookmarks for insert
with check (auth.uid() = user_id);

create policy "Users delete own bookmarks"
on bookmarks for delete
using (auth.uid() = user_id);
```

---

### Step 5: Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_public_key
```

Restart the server after saving.

---

### Step 6: Run the App

```bash
npm run dev
```

Open:

```
http://localhost:3000
```

---

## 🧪 Real-Time Test

1. Open the app in two browser tabs
2. Log in with Google
3. Add or delete a bookmark
4. Changes appear instantly in both tabs

---

## 🧠 Tech Stack

* Next.js (App Router)
* Supabase (Auth, Database, Realtime)
* Google OAuth
* Tailwind CSS
* TypeScript

---

## 📦 Deployment

The application is deployed on **Vercel**:

👉 [https://smart-bookmark-app-three-neon.vercel.app](https://smart-bookmark-app-three-neon.vercel.app)

---