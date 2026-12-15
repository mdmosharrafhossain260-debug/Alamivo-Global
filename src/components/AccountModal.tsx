import { useState } from 'react';
import { Bookmark, LogOut, ShieldCheck, X } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import { STAFF_ROLES } from '../data/seedData';
import type { RouteName } from '../types';
import { BrandMark } from './BrandMark';

export function AccountModal({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (r: RouteName, p?: string) => void;
}) {
  const {
    user,
    isAdmin,
    staffUser,
    staffLoading,
    authError,
    signInWithGoogle,
    signOutUser,
    staffLogin,
    staffLogout,
    bookmarks,
    articles,
    settings,
    fmtNum,
    t,
  } = useNews();

  const [tab, setTab] = useState<'reader' | 'staff'>('reader');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [staffError, setStaffError] = useState<string | null>(null);

  if (!open) return null;

  const effectiveTab = isAdmin ? tab : 'reader';
  const bookmarkedArticles = articles.filter((a) => bookmarks.includes(a.id));

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError(null);
    if (!username.trim() || !password) {
      setStaffError(t.credentialsRequiredError);
      return;
    }
    const res = await staffLogin(username.trim(), password);
    if (res.ok) {
      setUsername('');
      setPassword('');
      onClose();
      onNavigate('admin');
    } else {
      setStaffError(res.error || t.invalidCredentialsError);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg max-w-md w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2.5">
            <BrandMark size={28} className="w-7 h-7 shrink-0" />
            <h2 className="font-brand text-xl font-black text-stone-950 dark:text-white">
              {settings.siteName}
            </h2>
            {user?.photoURL && (
              <img
                src={user.photoURL}
                alt={user.displayName || t.account}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover border border-stone-300 dark:border-stone-700"
              />
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded">
            <button
              type="button"
              onClick={() => {
                setTab('reader');
                setStaffError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                effectiveTab === 'reader'
                  ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {t.readerAndAdminTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('staff');
                setStaffError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                effectiveTab === 'staff'
                  ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {t.staffDeskTab}
            </button>
          </div>
        )}

        {effectiveTab === 'reader' ? (
          <div className="space-y-4">
            {user ? (
              <div className="p-4 rounded border border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || t.readerFallbackName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-rose-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                        {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stone-950 dark:text-white truncate">
                        {user.displayName || t.readerFallbackName}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-stone-200 dark:border-stone-700 rounded cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.signOut}</span>
                  </button>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('admin');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold bg-rose-900 hover:bg-rose-800 text-white rounded cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t.openAdminCms}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {authError && (
                  <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 px-3 py-2 rounded">
                    {authError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 border border-stone-300 dark:border-stone-700 rounded font-semibold text-sm hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span>{t.signInWithGoogle}</span>
                </button>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-stone-300">
                <Bookmark className="w-3.5 h-3.5 text-rose-800 dark:text-rose-400" />
                <span>{t.savedBookmarks} ({fmtNum(bookmarkedArticles.length)})</span>
              </div>
              {bookmarkedArticles.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {t.bookmarkEmptyHint}
                </p>
              ) : (
                <div className="max-h-44 overflow-y-auto divide-y divide-stone-200 dark:divide-stone-800">
                  {bookmarkedArticles.map((art) => (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate('article', art.slug);
                      }}
                      className="w-full text-left py-2 text-xs font-semibold hover:text-rose-800 dark:hover:text-rose-400 cursor-pointer"
                    >
                      {art.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {staffUser ? (
              <div className="p-4 rounded border border-stone-200 dark:border-stone-800 space-y-3">
                <p className="text-sm font-bold">{staffUser.name}</p>
                <p className="text-xs text-stone-500">
                  {STAFF_ROLES[staffUser.role]?.label || staffUser.role}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('admin');
                    }}
                    className="flex-1 py-2 text-xs font-semibold bg-rose-900 text-white rounded cursor-pointer"
                  >
                    {t.openStaffDesk}
                  </button>
                  <button
                    type="button"
                    onClick={staffLogout}
                    className="px-3 py-2 text-xs font-semibold border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                  >
                    {t.signOut}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleStaffSubmit} className="space-y-3">
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {t.staffLoginHint}
                </p>
                {staffError && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded">
                    {staffError}
                  </p>
                )}
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.staffUsernamePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />
                <button
                  type="submit"
                  disabled={staffLoading}
                  className="w-full py-2.5 text-xs font-semibold bg-rose-900 hover:bg-rose-800 text-white rounded cursor-pointer disabled:opacity-50"
                >
                  {staffLoading ? t.signingIn : t.signInToStaffDesk}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
