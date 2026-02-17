"use client";

import { useEffect, useState } from "react";
import { supabase as getSupabase } from "@/lib/supabaseClient";
import { Trash2, LogOut, Bookmark } from "lucide-react";

type Bookmark = {
  id: string;
  title: string;
  url: string;
  created_at: string;
};

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [envError, setEnvError] = useState(false);

  // Check if environment variables are set
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setEnvError(true);
    }
  }, []);

  // Check login status
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }: any) => {
      setUser(data.user);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event: any, session: any) => {
        setUser(session?.user ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  // Fetch bookmarks
  const fetchBookmarks = async () => {
    const supabase = getSupabase();
    if (!supabase) return;

    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from("bookmarks")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching bookmarks:", error);
        return;
      }

      setBookmarks(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Setup realtime subscription
  useEffect(() => {
    const supabase = getSupabase();
    if (!user || !supabase) return;

    fetchBookmarks();

    const channel = (supabase as any)
      .channel("realtime-bookmarks")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookmarks" },
        (payload: any) => {
          console.log("realtime payload:", payload);
          // If INSERT event, and it contains the new row, optimistically add it
          try {
            if (payload?.eventType === "INSERT" && payload?.new) {
              setBookmarks((prev) => [payload.new, ...prev]);
              return;
            }
          } catch (e) {
            /* ignore */
          }

          // fallback: re-fetch full list
          fetchBookmarks();
        }
      )
      .subscribe();

    return () => {
      if (supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [user]);

  const login = async () => {
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const logout = async () => {
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      await supabase.auth.signOut();
      setBookmarks([]);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const addBookmark = async () => {
    const supabase = getSupabase();
    if (!supabase || !user) return;

    if (!title.trim() || !url.trim()) {
      alert("Please enter both title and URL");
      return;
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      alert("Please enter a valid URL (e.g., https://example.com)");
      return;
    }

    setIsAdding(true);
    try {
      const { data, error } = await (supabase as any)
        .from("bookmarks")
        .insert({
          title: title.trim(),
          url: url.trim(),
          user_id: user.id,
        })
        .select();

      if (error) {
        console.error("Error adding bookmark:", error);
        alert("Failed to add bookmark");
        return;
      }

      // Optimistically update UI with the inserted row(s)
      if (data && data.length > 0) {
        setBookmarks((prev) => [data[0], ...prev]);
      }

      setTitle("");
      setUrl("");
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to add bookmark");
    } finally {
      setIsAdding(false);
    }
  };

  const deleteBookmark = async (id: string) => {
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      const { data, error } = await (supabase as any)
        .from("bookmarks")
        .delete()
        .eq("id", id)
        .select();

      if (error) {
        console.error("Error deleting bookmark:", error);
        alert("Failed to delete bookmark");
        return;
      }

      // Optimistically remove from UI
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to delete bookmark");
    }
  };

  // Not logged in
  if (envError) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 to-blue-800">
        <div className="bg-white p-8 rounded-lg shadow-xl text-center max-w-md">
          <h1 className="text-2xl font-bold mb-4 text-red-600">⚠️ Configuration Error</h1>
          <p className="text-gray-600 mb-6">
            Environment variables are not set. Please follow the setup guide:
          </p>
          <ol className="text-left text-sm text-gray-600 mb-6 space-y-2">
            <li>1. Create a Supabase project at https://supabase.com</li>
            <li>2. Copy your Project URL and Anon Key</li>
            <li>3. Paste them into <code className="bg-gray-100 px-2 py-1 rounded">.env.local</code></li>
            <li>4. Restart the development server</li>
          </ol>
          <p className="text-xs text-gray-500">See SETUP_GUIDE.md for detailed instructions</p>
        </div>
      </main>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 to-blue-800">
        <div className="bg-white p-8 rounded-lg shadow-xl text-center max-w-md">
          <div className="flex justify-center mb-4">
            <Bookmark className="w-12 h-12 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold mb-2 text-gray-800">
            Smart Bookmark App
          </h1>
          <p className="text-gray-600 mb-6">
            Save and organize your bookmarks in real-time. Sign in with Google
            to get started.
          </p>
          <button
            onClick={login}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition duration-200 flex items-center justify-center gap-2"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Sign in with Google
          </button>
        </div>
      </main>
    );
  }

  // Logged in
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <Bookmark className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-800">My Bookmarks</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{user.email}</span>
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition duration-200"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Add Bookmark Form */}
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">
            Add New Bookmark
          </h2>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              className="border border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              placeholder="Bookmark title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addBookmark()}
              disabled={isAdding}
            />
            <input
              type="url"
              className="border border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              placeholder="URL (e.g., https://example.com)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addBookmark()}
              disabled={isAdding}
            />
            <button
              onClick={addBookmark}
              disabled={isAdding}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition duration-200 font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isAdding ? "Adding..." : "Add Bookmark"}
            </button>
          </div>
        </div>

        {/* Bookmarks List */}
        <div className="bg-white rounded-lg shadow">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading...</div>
          ) : bookmarks.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Bookmark className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No bookmarks yet. Add one to get started!</p>
            </div>
          ) : (
            <ul className="divide-y">
              {bookmarks.map((bookmark) => (
                <li
                  key={bookmark.id}
                  className="flex justify-between items-center p-4 hover:bg-gray-50 transition duration-150"
                >
                  <div className="flex-1 min-w-0">
                    <a
                      href={bookmark.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline font-semibold block truncate"
                      title={bookmark.title}
                    >
                      {bookmark.title}
                    </a>
                    <p className="text-xs text-gray-500 truncate mt-1">
                      {bookmark.url}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteBookmark(bookmark.id)}
                    className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition duration-200"
                    title="Delete bookmark"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Info */}
        <p className="text-center text-gray-500 text-sm mt-8">
          💡 Open this page in another tab and add a bookmark to see real-time
          updates!
        </p>
      </div>
    </main>
  );
}
