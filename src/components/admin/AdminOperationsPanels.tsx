import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  Edit3,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { getAuthHeaders } from '../../utils/authHeaders';
import { STAFF_ROLES } from '../../data/seedData';
import { TOP_LANGUAGES } from '../../data/translations';

export const STAFF_ROLE_LABELS_BN: Record<StaffRoleKey, string> = {
  news_editor: 'সংবাদ ও ওয়্যার সম্পাদক',
  breaking_editor: 'সংবাদ অ্যালার্ট সম্পাদক',
  ad_affiliate_manager: 'বিজ্ঞাপন ও অ্যাফিলিয়েট ম্যানেজার',
  seo_manager: 'জিএসসি ও এসইও ম্যানেজার',
  moderator: 'মন্তব্য মডারেটর',
  layout_editor: 'লেআউট ও ই-পেপার সম্পাদক',
  photocard_designer: 'ফটোকার্ড ও মিডিয়া ডিজাইনার',
  managing_editor: 'ব্যবস্থাপনা সম্পাদক',
};
import type {
  AdSlot,
  AffiliateLink,
  Article,
  BreakingNewsItem,
  Category,
  HomepageSection,
  LanguageCode,
  Reporter,
  SectionLayoutType,
  StaffRoleKey,
} from '../../types';
import { ResilientImage } from '../ResilientImage';

async function uploadFileToServer(file: File, folder = 'general'): Promise<string | null> {
  if (file.size > 40 * 1024 * 1024) {
    throw new Error('ফাইলের আকার ৪০ মেগাবাইটের নিচে হতে হবে');
  }
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('ফাইল পড়তে সমস্যা হয়েছে'));
    reader.readAsDataURL(file);
  });
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/upload-media', {
    method: 'POST',
    headers,
    body: JSON.stringify({ fileName: file.name, dataUrl: base64, folder }),
  });
  if (!res.ok) throw new Error('আপলোড ব্যর্থ হয়েছে');
  const d = await res.json();
  return d.url || null;
}

export function AdminBreakingPanel() {
  const { breakingNews, allArticles, saveBreakingNews, deleteBreakingNews } = useNews();
  const [title, setTitle] = useState('');
  const [articleId, setArticleId] = useState('');
  const [priority, setPriority] = useState(1);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const linked = allArticles.find((a) => a.id === articleId);
    const now = new Date().toISOString();
    const item: BreakingNewsItem = {
      id: `bn-${Date.now()}`,
      title: title.trim(),
      articleId: linked?.id,
      articleSlug: linked?.slug,
      priority,
      isActive: true,
      isPinned: false,
      startTime: now,
      createdAt: now,
      expiresAt: new Date(Date.now() + 12 * 3600_000).toISOString(),
    };
    await saveBreakingNews(item);
    setTitle('');
    setArticleId('');
  };

  return (
    <div className="space-y-6 text-xs">
      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
      >
        <h3 className="font-serif text-lg font-bold">
          নতুন টিকার অ্যালার্ট যোগ করুন (১২ ঘণ্টা পর স্বয়ংক্রিয়ভাবে বন্ধ হবে)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="সংবাদ অ্যালার্টের শিরোনাম লিখুন..."
            className="md:col-span-6 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <select
            value={articleId}
            onChange={(e) => setArticleId(e.target.value)}
            className="md:col-span-4 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
          >
            <option value="">ঐচ্ছিক: সংবাদের সাথে যুক্ত করুন</option>
            {allArticles.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={10}
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
            className="md:col-span-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
            title="অগ্রাধিকার নম্বর"
          />
          <button
            type="submit"
            className="md:col-span-1 px-3 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
          >
            যোগ করুন
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">টিকার তালিকা ({breakingNews.length})</h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {breakingNews.map((item) => (
            <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="font-semibold text-sm text-stone-950 dark:text-white">{item.title}</p>
                <p className="text-stone-500">
                  অগ্রাধিকার #{item.priority} · {item.isActive ? 'টিকার চালু আছে' : 'বিরতিতে আছে'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void saveBreakingNews({ ...item, isActive: !item.isActive })}
                  className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                >
                  {item.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteBreakingNews(item.id)}
                  className="p-1.5 text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminReportersPanel({
  onUseByline,
}: {
  onUseByline: (rep: Reporter) => void;
}) {
  const { reporters, saveReporter, deleteReporter, isAdmin, showToast } = useNews();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Staff Reporter');
  const [beat, setBeat] = useState('');
  const [email, setEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [bio, setBio] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRoleKey>('news_editor');
  const [isActive, setIsActive] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDesignation('Staff Reporter');
    setBeat('');
    setEmail('');
    setPhotoUrl('');
    setBio('');
    setUsername('');
    setPassword('');
    setRole('news_editor');
    setIsActive(true);
  };

  const startEdit = (r: Reporter) => {
    setEditingId(r.id);
    setName(r.name);
    setDesignation(r.designation);
    setBeat(r.beat || '');
    setEmail(r.email || '');
    setPhotoUrl(r.photoUrl || '');
    setBio(r.bio || '');
    setUsername(r.username || '');
    setPassword('');
    setRole(r.role || 'news_editor');
    setIsActive(r.isActive);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const url = await uploadFileToServer(f, 'reporters');
      if (url) {
        setPhotoUrl(url);
        showToast('প্রতিবেদকের ছবি আপলোড হয়েছে');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const rep: Reporter = {
      id: editingId || `rep-${Date.now()}`,
      name: name.trim(),
      designation: designation.trim() || 'Staff Reporter',
      beat: beat.trim(),
      email: email.trim(),
      photoUrl: photoUrl.trim(),
      bio: bio.trim(),
      username: username.trim(),
      role,
      hasPassword: Boolean(password || reporters.find((r) => r.id === editingId)?.hasPassword),
      isActive,
      updatedAt: new Date().toISOString(),
    };
    await saveReporter(rep, password || undefined);
    resetForm();
  };

  return (
    <div className="space-y-6 text-xs">
      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold">
              {editingId ? 'প্রতিবেদক ও স্টাফ অ্যাক্সেস সম্পাদনা' : 'নতুন প্রতিবেদক ও স্টাফ ভূমিকা যোগ করুন'}
            </h3>
            {editingId && (
              <button type="button" onClick={resetForm} className="underline cursor-pointer">
                সম্পাদনা বাতিল
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="যেমন: তারেক মাহমুদ"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="পদবি (যেমন: জ্যেষ্ঠ প্রতিবেদক)"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={beat}
              onChange={(e) => setBeat(e.target.value)}
              placeholder="বিভাগ / বিট (যেমন: রাজনীতি / বিশ্ব)"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="desk@alamivo.com"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="লগইন ইউজারনেম (যেমন: tariq.editor)"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editingId ? 'পাসওয়ার্ড অপরিবর্তিত রাখতে ফাঁকা রাখুন' : 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)'}
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRoleKey)}
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            >
              {(Object.keys(STAFF_ROLES) as StaffRoleKey[]).map((rk) => (
                <option key={rk} value={rk}>
                  {STAFF_ROLE_LABELS_BN[rk] || STAFF_ROLES[rk].label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="ছবির লিংক অথবা আপলোড করুন..."
                className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
              <label className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold shrink-0">
                আপলোড
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-rose-800"
              />
              <span>নিউজরুম তালিকায় সক্রিয় ও লগইন চালু</span>
            </label>
          </div>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="প্রতিবেদকের সংক্ষিপ্ত পরিচিতি..."
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
          >
            {editingId ? 'প্রতিবেদক হালনাগাদ করুন' : 'প্রতিবেদক সংরক্ষণ করুন'}
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          নিউজরুমের প্রতিবেদক ও সংবাদদাতা ({reporters.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reporters.map((r) => (
            <div
              key={r.id}
              className="border border-stone-200 dark:border-stone-800 rounded p-4 flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                  <ResilientImage src={r.photoUrl} alt={r.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-stone-950 dark:text-white truncate">{r.name}</p>
                  <p className="text-stone-500">{r.designation}</p>
                  {r.username && (
                    <p className="font-mono text-[11px] text-rose-800 dark:text-rose-400">
                      @{r.username} · {r.role ? (STAFF_ROLE_LABELS_BN[r.role] || STAFF_ROLES[r.role]?.label) : 'স্টাফ'}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => onUseByline(r)}
                  className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
                >
                  বাইলাইন ব্যবহার করুন
                </button>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(r)}
                      className="px-2.5 py-1 rounded border border-stone-200 dark:border-stone-700 cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteReporter(r.id)}
                      className="p-1 text-rose-700 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminAffiliatesPanel() {
  const { affiliateLinks, categories, settings, saveSettings, saveAffiliate, deleteAffiliate, showToast } = useNews();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('Amazon / Partner Store');
  const [productUrl, setProductUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [priceText, setPriceText] = useState('');
  const [badgeText, setBadgeText] = useState('Recommended');
  const [ctaText, setCtaText] = useState('View Offer');
  const [customShareTitle, setCustomShareTitle] = useState('');
  const [customShareBody, setCustomShareBody] = useState('');
  const [targetCategories, setTargetCategories] = useState<string[]>(['all']);

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setPlatform('Amazon / Partner Store');
    setProductUrl('');
    setImageUrl('');
    setPriceText('');
    setBadgeText('Recommended');
    setCtaText('View Offer');
    setCustomShareTitle('');
    setCustomShareBody('');
    setTargetCategories(['all']);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !productUrl.trim()) return;
    const item: AffiliateLink = {
      id: editingId || `aff-${Date.now()}`,
      title: title.trim(),
      platform: platform.trim(),
      productUrl: productUrl.trim(),
      imageUrl: imageUrl.trim(),
      priceText: priceText.trim(),
      badgeText: badgeText.trim(),
      ctaText: ctaText.trim(),
      customShareTitle: customShareTitle.trim(),
      customShareBody: customShareBody.trim(),
      targetCategories,
      isActive: true,
      clicks: affiliateLinks.find((a) => a.id === editingId)?.clicks || 0,
    };
    await saveAffiliate(item);
    reset();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const url = await uploadFileToServer(f, 'affiliate');
      if (url) setImageUrl(url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে');
    }
  };

  const affiliatesEnabled = settings.showAffiliates === true;

  return (
    <div className="space-y-6 text-xs">
      {/* Master Affiliate Visibility Switch (Default OFF) */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold">
            অ্যাফিলিয়েট প্রদর্শন নিয়ন্ত্রণ (মূল সুইচ)
          </h3>
          <p className="text-stone-500">
            অবস্থা:{' '}
            <strong className={affiliatesEnabled ? 'text-emerald-600' : 'text-stone-600 dark:text-stone-400'}>
              {affiliatesEnabled ? 'চালু — হেডার ও সংবাদে দেখা যাবে' : 'বন্ধ — ওয়েবসাইটে সম্পূর্ণ লুকানো'}
            </strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void saveSettings({ showAffiliates: !affiliatesEnabled })}
          className={`px-4 py-2 rounded font-semibold text-white cursor-pointer ${
            affiliatesEnabled ? 'bg-rose-900 hover:bg-rose-800' : 'bg-emerald-700 hover:bg-emerald-600'
          }`}
        >
          {affiliatesEnabled ? 'অ্যাফিলিয়েট চালু আছে (বন্ধ করতে ক্লিক করুন)' : 'অ্যাফিলিয়েট বন্ধ আছে (চালু করতে ক্লিক করুন)'}
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold">
            {editingId ? 'অ্যাফিলিয়েট লিংক সম্পাদনা' : 'যেকোনো ওয়েবসাইটের অ্যাফিলিয়েট লিংক যোগ করুন'}
          </h3>
          {editingId && (
            <button type="button" onClick={reset} className="underline cursor-pointer">
              রিসেট
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: গ্লোবাল মার্কেট রিপোর্ট"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            placeholder="প্ল্যাটফর্ম (যেমন: Amazon / কাস্টম সাইট)"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="url"
            required
            value={productUrl}
            onChange={(e) => setProductUrl(e.target.value)}
            placeholder="https://..."
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="মূল্য / অফার লেবেল"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            placeholder="ব্যাজ লেখা"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={ctaText}
            onChange={(e) => setCtaText(e.target.value)}
            placeholder="বাটনের লেখা"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">বিভাগসমূহ:</span>
          {['all', ...categories.slice(0, 8).map((c) => c.id)].map((cid) => {
            const active = targetCategories.includes(cid);
            return (
              <button
                key={cid}
                type="button"
                onClick={() =>
                  setTargetCategories((prev) =>
                    active ? prev.filter((x) => x !== cid) : [...prev, cid]
                  )
                }
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  active
                    ? 'bg-rose-900 text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                {cid === 'all' ? 'সব' : cid}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={customShareTitle}
            onChange={(e) => setCustomShareTitle(e.target.value)}
            placeholder="কাস্টম শেয়ার শিরোনাম..."
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="পণ্যের ছবির লিংক"
              className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <label className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold">
              ছবি আপলোড
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        </div>
        <textarea
          rows={2}
          value={customShareBody}
          onChange={(e) => setCustomShareBody(e.target.value)}
          placeholder="সংবাদ ও সোশ্যাল শেয়ারে প্রদর্শিত কাস্টম প্রচারণার লেখা..."
          className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
        >
          {editingId ? 'অ্যাফিলিয়েট লিংক হালনাগাদ করুন' : 'অ্যাফিলিয়েট লিংক সংরক্ষণ করুন'}
        </button>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          পরিচালিত অ্যাফিলিয়েট লিংক ({affiliateLinks.length})
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {affiliateLinks.map((aff) => (
            <div key={aff.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="font-bold text-sm">{aff.title}</p>
                <p className="text-stone-500">
                  {aff.platform} · {aff.priceText || 'অফার'} · ক্লিক: {aff.clicks || 0} ·
                  বিভাগ: {aff.targetCategories.join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const msg = `${aff.customShareTitle || aff.title}\n${aff.customShareBody || ''}\n${aff.productUrl}`;
                    navigator.clipboard?.writeText(msg).catch(() => {});
                    showToast('অ্যাফিলিয়েট শেয়ার পোস্ট কপি হয়েছে!');
                  }}
                  className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                >
                  শেয়ার পোস্ট কপি করুন
                </button>
                <button
                  type="button"
                  onClick={() => void saveAffiliate({ ...aff, isActive: !aff.isActive })}
                  className="px-2.5 py-1.5 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
                >
                  {aff.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(aff.id);
                    setTitle(aff.title);
                    setPlatform(aff.platform);
                    setProductUrl(aff.productUrl);
                    setImageUrl(aff.imageUrl);
                    setPriceText(aff.priceText || '');
                    setBadgeText(aff.badgeText || '');
                    setCtaText(aff.ctaText || '');
                    setCustomShareTitle(aff.customShareTitle || '');
                    setCustomShareBody(aff.customShareBody || '');
                    setTargetCategories(aff.targetCategories);
                  }}
                  className="p-1.5 border border-stone-200 dark:border-stone-700 rounded cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void deleteAffiliate(aff.id)}
                  className="p-1.5 text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminCategoriesPanel() {
  const { categories, saveCategory, deleteCategory } = useNews();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [color, setColor] = useState('#881337');
  const [order, setOrder] = useState(categories.length + 1);
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanSlug =
      slug.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const cat: Category = {
      id: editingId || cleanSlug,
      name: name.trim(),
      slug: cleanSlug,
      color,
      order,
      description: description.trim(),
      isActive,
      subCategories: categories.find((c) => c.id === editingId)?.subCategories,
    };
    await saveCategory(cat);
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
  };

  return (
    <div className="space-y-6 text-xs">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
      >
        <h3 className="font-serif text-lg font-bold">
          {editingId ? 'বিভাগ সম্পাদনা করুন' : 'নতুন বিভাগ যোগ করুন'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="যেমন: জলবায়ু ও বিজ্ঞান"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="climate-science"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-12 rounded cursor-pointer"
            />
            <input
              type="number"
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
              className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
            />
          </div>
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-rose-800"
            />
            <span>নেভিগেশন বারে দেখান</span>
          </label>
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="বিভাগের সংক্ষিপ্ত বিবরণ..."
          className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer"
        >
          {editingId ? 'বিভাগ হালনাগাদ করুন' : 'বিভাগ সংরক্ষণ করুন'}
        </button>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          পোর্টালের সকল বিভাগ ({categories.length})
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {categories.map((cat) => (
            <div key={cat.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm">
                  #{cat.order} · {cat.name} ({cat.postCount || 0})
                </p>
                <p className="text-stone-500">
                  /{cat.slug} · {cat.isActive ? 'দৃশ্যমান' : 'লুকানো'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(cat.id);
                    setName(cat.name);
                    setSlug(cat.slug);
                    setColor(cat.color);
                    setOrder(cat.order);
                    setDescription(cat.description || '');
                    setIsActive(cat.isActive);
                  }}
                  className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
                >
                  সম্পাদনা
                </button>
                <button
                  type="button"
                  onClick={() => void deleteCategory(cat.id)}
                  className="p-1.5 text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminSectionsPanel() {
  const { homepageSections, saveHomepageSection } = useNews();
  const [editing, setEditing] = useState<HomepageSection | null>(null);

  const ordered = [...homepageSections].sort((a, b) => a.order - b.order);

  const move = async (sec: HomepageSection, dir: -1 | 1) => {
    const idx = ordered.findIndex((s) => s.id === sec.id);
    const swap = ordered[idx + dir];
    if (!swap) return;
    await saveHomepageSection({ ...sec, order: swap.order });
    await saveHomepageSection({ ...swap, order: sec.order });
  };

  return (
    <div className="space-y-6 text-xs">
      {editing && (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
          <h3 className="font-serif text-lg font-bold">সেকশন সম্পাদনা: {editing.title}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <select
              value={editing.type}
              onChange={(e) =>
                setEditing({ ...editing, type: e.target.value as SectionLayoutType })
              }
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            >
              <option value="hero">প্রধান লিড (Hero)</option>
              <option value="category_grid">বিভাগ গ্রিড</option>
              <option value="category_split">বিভাগ স্প্লিট</option>
              <option value="two_column_cards">দুই কলামের কার্ড</option>
              <option value="trending">ট্রেন্ডিং স্ট্রিপ</option>
              <option value="opinion">মতামত কলাম</option>
              <option value="photo_gallery">ছবি গ্যালারি</option>
              <option value="video">ভিডিও প্রদর্শনী</option>
            </select>
            <input
              type="number"
              min={1}
              max={12}
              value={editing.postCount}
              onChange={(e) => setEditing({ ...editing, postCount: Number(e.target.value) })}
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.isEnabled}
                onChange={(e) => setEditing({ ...editing, isEnabled: e.target.checked })}
                className="accent-rose-800"
              />
              <span>সেকশন চালু</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(editing.adEnabled)}
                onChange={(e) => setEditing({ ...editing, adEnabled: e.target.checked })}
                className="accent-rose-800"
              />
              <span>নিচে ব্যানার বিজ্ঞাপন দেখান</span>
            </label>
            <button
              type="button"
              onClick={async () => {
                await saveHomepageSection(editing);
                setEditing(null);
              }}
              className="px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer ml-auto"
            >
              সেকশন সংরক্ষণ করুন
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          হোমপেজ সেকশনের ক্রম ও বিন্যাস ({ordered.length})
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {ordered.map((sec, idx) => (
            <div key={sec.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm">{sec.title}</p>
                <p className="text-stone-500">
                  ধরন: {sec.type} · সংবাদ সংখ্যা: {sec.postCount} ·{' '}
                  {sec.isEnabled ? 'চালু' : 'লুকানো'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void move(sec, -1)}
                  className="p-1.5 border border-stone-200 dark:border-stone-700 rounded disabled:opacity-40 cursor-pointer"
                  title="উপরে নিন"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === ordered.length - 1}
                  onClick={() => void move(sec, 1)}
                  className="p-1.5 border border-stone-200 dark:border-stone-700 rounded disabled:opacity-40 cursor-pointer"
                  title="নিচে নিন"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(sec)}
                  className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                >
                  বিন্যাস করুন
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminAdsPanel() {
  const { adSlots, settings, toggleAllAds, saveAdSlot, showToast } = useNews();
  const [filter, setFilter] = useState<'all' | 'enabled' | 'disabled' | 'entry'>('all');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<AdSlot | null>(null);
  const [countryCodesInput, setCountryCodesInput] = useState('');

  const openEdit = (slot: AdSlot) => {
    setEditing(slot);
    setCountryCodesInput((slot.targetCountries || []).join(', '));
  };

  const openCreate = () => {
    const newId = `AD-CUSTOM-${Date.now().toString().slice(-6)}`;
    setEditing({
      id: newId,
      name: '',
      position: 'sidebar',
      isEnabled: true,
      adType: 'banner',
      priority: adSlots.length + 1,
      adText: '',
      imageUrl: '',
      targetUrl: '',
      targetLanguages: [],
      targetCountries: [],
    });
    setCountryCodesInput('');
  };

  const filtered = adSlots.filter((s) => {
    if (filter === 'enabled' && !s.isEnabled) return false;
    if (filter === 'disabled' && s.isEnabled) return false;
    if (
      filter === 'entry' &&
      !['AD-VIDEO-INTRO', 'AD-NOTIF-1', 'AD-NOTIF-2'].includes(s.id)
    ) {
      return false;
    }
    if (langFilter === 'global') {
      const hasTargets =
        (s.targetLanguages && s.targetLanguages.length > 0) ||
        (s.targetCountries && s.targetCountries.length > 0);
      if (hasTargets) return false;
    } else if (langFilter !== 'all') {
      if (!s.targetLanguages?.includes(langFilter as LanguageCode)) return false;
    }
    const q = search.trim().toLowerCase();
    if (q) {
      return (
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q) ||
        (s.targetCountries || []).some((c) => c.toLowerCase().includes(q)) ||
        (s.targetLanguages || []).some((l) => l.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, isVideo: boolean) => {
    const f = e.target.files?.[0];
    if (!f || !editing) return;
    try {
      const url = await uploadFileToServer(f, isVideo ? 'videos' : 'ads');
      if (url) {
        setEditing(isVideo ? { ...editing, videoUrl: url } : { ...editing, imageUrl: url });
        showToast(isVideo ? 'ভিডিও বিজ্ঞাপন আপলোড হয়েছে' : 'বিজ্ঞাপনের ছবি আপলোড হয়েছে');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Master Switch */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold">
            সকল ওয়েবসাইট বিজ্ঞাপন নিয়ন্ত্রণ (মূল সুইচ)
          </h3>
          <p className="text-stone-500">
            অবস্থা:{' '}
            <strong className={settings.allAdsEnabled ? 'text-emerald-600' : 'text-rose-700'}>
              {settings.allAdsEnabled ? 'সকল বিজ্ঞাপন চালু আছে' : 'সকল বিজ্ঞাপন বন্ধ আছে'}
            </strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void toggleAllAds(!settings.allAdsEnabled)}
          className={`px-4 py-2 rounded font-semibold text-white cursor-pointer ${
            settings.allAdsEnabled ? 'bg-rose-900 hover:bg-rose-800' : 'bg-emerald-700 hover:bg-emerald-600'
          }`}
        >
          {settings.allAdsEnabled ? 'সব বিজ্ঞাপন চালু (বন্ধ করতে ক্লিক করুন)' : 'সব বিজ্ঞাপন বন্ধ (চালু করতে ক্লিক করুন)'}
        </button>
      </div>

      {/* Dedicated Notification Ads Toggle */}
      {(() => {
        const notifSlots = adSlots.filter((s) => s.id === 'AD-NOTIF-1' || s.id === 'AD-NOTIF-2');
        const anyNotifEnabled = notifSlots.some((s) => s.isEnabled);
        return (
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-lg font-bold">
                নোটিফিকেশন বিজ্ঞাপন নিয়ন্ত্রণ
              </h3>
              <p className="text-stone-500">
                অবস্থা:{' '}
                <strong className={anyNotifEnabled ? 'text-emerald-600' : 'text-amber-700 dark:text-amber-400'}>
                  {anyNotifEnabled ? 'নোটিফিকেশন বিজ্ঞাপন চালু' : 'নোটিফিকেশন বিজ্ঞাপন বন্ধ'}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextEnabled = !anyNotifEnabled;
                void (async () => {
                  for (const slot of notifSlots) {
                    await saveAdSlot({ ...slot, isEnabled: nextEnabled });
                  }
                })();
              }}
              className={`px-4 py-2 rounded font-semibold text-white cursor-pointer ${
                anyNotifEnabled ? 'bg-rose-900 hover:bg-rose-800' : 'bg-emerald-700 hover:bg-emerald-600'
              }`}
            >
              {anyNotifEnabled
                ? 'নোটিফিকেশন বিজ্ঞাপন চালু (বন্ধ করতে ক্লিক করুন)'
                : 'নোটিফিকেশন বিজ্ঞাপন বন্ধ (চালু করতে ক্লিক করুন)'}
            </button>
          </div>
        );
      })()}

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const parsedCountries = Array.from(
              new Set(
                countryCodesInput
                  .split(/[,\s]+/)
                  .map((c) => c.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))
                  .filter((c) => c.length === 2)
              )
            );
            await saveAdSlot({
              ...editing,
              name: editing.name.trim() || editing.id,
              targetCountries: parsedCountries.length > 0 ? parsedCountries : undefined,
              targetLanguages:
                editing.targetLanguages && editing.targetLanguages.length > 0
                  ? editing.targetLanguages
                  : undefined,
            });
            setEditing(null);
            setCountryCodesInput('');
          }}
          className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-serif text-base font-bold">
              বিজ্ঞাপন স্লট বিন্যাস: {editing.id} ({editing.position})
            </h4>
            <button type="button" onClick={() => setEditing(null)} className="underline cursor-pointer">
              বন্ধ করুন
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="বিজ্ঞাপন স্লটের নাম / শিরোনাম"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={editing.adText || ''}
              onChange={(e) => setEditing({ ...editing, adText: e.target.value })}
              placeholder="বিজ্ঞাপনের বিবরণ"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editing.imageUrl || ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="বিজ্ঞাপনের ছবি / পোস্টার লিংক"
                className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
              <label className="px-3 py-2 border border-stone-300 dark:border-stone-700 rounded cursor-pointer font-semibold">
                আপলোড
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleUpload(e, false)}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              value={editing.targetUrl || ''}
              onChange={(e) => setEditing({ ...editing, targetUrl: e.target.value })}
              placeholder="টার্গেট ক্লিক লিংক"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          {editing.adType === 'video' && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editing.videoUrl || ''}
                onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                placeholder="ভিডিও লিংক (MP4 / YouTube) অথবা আপলোড করুন..."
                className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
              <label className="px-3 py-2 border border-stone-300 dark:border-stone-700 rounded cursor-pointer font-semibold">
                ভিডিও আপলোড
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => void handleUpload(e, true)}
                  className="hidden"
                />
              </label>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                অবস্থান (Position)
              </label>
              <input
                type="text"
                value={editing.position}
                onChange={(e) => setEditing({ ...editing, position: e.target.value })}
                placeholder="sidebar, header, in_article..."
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                বিজ্ঞাপনের ধরন
              </label>
              <select
                value={editing.adType}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    adType: e.target.value as 'banner' | 'video' | 'notification',
                  })
                }
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
              >
                <option value="banner">ব্যানার</option>
                <option value="video">ভিডিও</option>
                <option value="notification">নোটিফিকেশন</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                লক্ষ্য দেশসমূহ (আইএসও কোড, যেমন: BD, US, GB)
              </label>
              <input
                type="text"
                value={countryCodesInput}
                onChange={(e) => setCountryCodesInput(e.target.value)}
                placeholder="ফাঁকা রাখলে সব দেশ"
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent uppercase"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                লক্ষ্য ভাষাসমূহ (ফাঁকা রাখলে সব ভাষায় দেখা যাবে)
              </label>
              <button
                type="button"
                onClick={() => setEditing({ ...editing, targetLanguages: [] })}
                className="text-[11px] underline text-stone-500 cursor-pointer"
              >
                সব ভাষা
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto p-2 rounded border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/40">
              {TOP_LANGUAGES.map((lang) => {
                const selected = Boolean(editing.targetLanguages?.includes(lang.code));
                return (
                  <label
                    key={lang.code}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] cursor-pointer ${
                      selected
                        ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-semibold'
                        : 'border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => {
                        const prev = editing.targetLanguages || [];
                        const next = prev.includes(lang.code)
                          ? prev.filter((c) => c !== lang.code)
                          : [...prev, lang.code];
                        setEditing({ ...editing, targetLanguages: next });
                      }}
                      className="accent-rose-800"
                    />
                    <span className="truncate">
                      {lang.code.toUpperCase()} · {lang.nativeName}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={editing.isEnabled}
                onChange={(e) => setEditing({ ...editing, isEnabled: e.target.checked })}
                className="accent-rose-800"
              />
              <span>বিজ্ঞাপন স্লট চালু</span>
            </label>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer"
            >
              বিজ্ঞাপন সংরক্ষণ করুন
            </button>
          </div>
        </form>
      )}

      {/* Filter & List */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', `সব স্লট (${adSlots.length})`],
                ['entry', 'এন্ট্রি ভিডিও ও নোটিফিকেশন'],
                ['enabled', 'শুধু চালু'],
                ['disabled', 'শুধু বন্ধ'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 rounded font-semibold cursor-pointer ${
                  filter === k
                    ? 'bg-rose-900 text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন বিজ্ঞাপন স্লট</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            >
              <option value="all">সব ভাষা ও দেশ</option>
              <option value="global">শুধু গ্লোবাল বিজ্ঞাপন</option>
              {TOP_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code.toUpperCase()} — {l.nativeName}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="আইডি, দেশ বা ভাষা খুঁজুন..."
              className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent w-56"
            />
          </div>
        </div>

        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {filtered.map((slot) => {
            const targetLangs = slot.targetLanguages?.length
              ? slot.targetLanguages.map((l) => l.toUpperCase()).join(', ')
              : '';
            const targetCountries = slot.targetCountries?.length
              ? slot.targetCountries.join(', ')
              : '';
            return (
              <div key={slot.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold">
                    <span className="font-mono text-rose-800 dark:text-rose-400 mr-2">{slot.id}</span>
                    {slot.name}
                  </p>
                  <p className="text-stone-500">
                    অবস্থান: {slot.position} · {slot.adType === 'banner' ? 'ব্যানার' : slot.adType === 'video' ? 'ভিডিও' : 'নোটিফিকেশন'} · {slot.isEnabled ? 'চালু' : 'বন্ধ'}
                    {targetLangs ? ` · ভাষা: ${targetLangs}` : ''}
                    {targetCountries ? ` · দেশ: ${targetCountries}` : ''}
                    {!targetLangs && !targetCountries ? ' · গ্লোবাল (সব)' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void saveAdSlot({ ...slot, isEnabled: !slot.isEnabled })}
                    className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                  >
                    {slot.isEnabled ? 'বন্ধ করুন' : 'চালু করুন'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(slot)}
                    className="px-3 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer"
                  >
                    সম্পাদনা
                  </button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-6 text-center text-stone-500">এই ফিল্টারে কোনো বিজ্ঞাপন স্লট পাওয়া যায়নি।</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminCommentsPanel() {
  const { comments, moderateComment, deleteComment } = useNews();
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending'>('all');

  const list = comments.filter((c) => (filter === 'all' ? true : c.status === filter));

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-lg font-bold">
          পাঠকদের মন্তব্য ব্যবস্থাপনা ({comments.length})
        </h3>
        <div className="flex items-center gap-2">
          {(
            [
              ['all', 'সব মন্তব্য'],
              ['approved', 'অনুমোদিত'],
              ['pending', 'অপেক্ষমাণ'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`px-3 py-1.5 rounded font-semibold cursor-pointer ${
                filter === k ? 'bg-rose-900 text-white' : 'bg-stone-100 dark:bg-stone-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-stone-200 dark:divide-stone-800">
        {list.map((c) => (
          <div key={c.id} className="py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">
                {c.authorName} · <span className="text-stone-500">সংবাদ: {c.articleTitle || c.articleId}</span>
              </span>
              <span className="font-mono text-[11px]">{c.status === 'approved' ? 'অনুমোদিত' : 'অপেক্ষমাণ'}</span>
            </div>
            <p className="text-stone-700 dark:text-stone-300">{c.content}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void moderateComment(c.id, 'approved')}
                className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer"
              >
                অনুমোদন করুন
              </button>
              <button
                type="button"
                onClick={() => void moderateComment(c.id, 'pending')}
                className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
              >
                স্থগিত রাখুন
              </button>
              <button
                type="button"
                onClick={() => void deleteComment(c.id)}
                className="px-2.5 py-1 rounded text-rose-700 hover:underline cursor-pointer ml-auto"
              >
                মুছে ফেলুন
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminEPaperPanel({
  onEditArticle,
}: {
  onEditArticle: (article: Article) => void;
}) {
  const { settings, saveSettings, articles, navigate } = useNews();
  const [edition, setEdition] = useState(settings.epaperEdition);
  const [volume, setVolume] = useState(settings.epaperVolume);
  const [issue, setIssue] = useState(settings.epaperIssue);
  const [price, setPrice] = useState(settings.epaperPrice);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings({
      epaperEdition: edition,
      epaperVolume: volume,
      epaperIssue: issue,
      epaperPrice: price,
    });
  };

  return (
    <div className="space-y-6 text-xs">
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold">প্রিন্ট ও ডিজিটাল ই-পেপার তথ্য</h3>
          <button
            type="button"
            onClick={() => navigate('epaper')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold rounded cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>ব্রডশিট খুলুন</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="font-semibold block">সংস্করণের নাম</label>
            <input
              type="text"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">বর্ষ</label>
            <input
              type="text"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">সংখ্যা</label>
            <input
              type="text"
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">মূল্য</label>
            <input
              type="text"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer"
        >
          ই-পেপার তথ্য সংরক্ষণ করুন
        </button>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          আজকের প্রথম পাতার সংবাদসমূহ
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {articles.slice(0, 6).map((art, idx) => (
            <div key={art.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  কলাম স্লট #{idx + 1} · {art.title}
                </p>
                <p className="text-stone-500">
                  {art.categoryName} · {art.authorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEditArticle(art)}
                className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
              >
                সম্পাদনা করুন
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminMediaPanel({
  onUseImage,
}: {
  onUseImage: (url: string) => void;
}) {
  const { mediaLibrary, addMediaAsset, showToast } = useNews();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      const url = await uploadFileToServer(f, 'media');
      if (url) {
        await addMediaAsset({
          id: `med-${Date.now()}`,
          title: f.name,
          url,
          alt: f.name,
          type: f.type.startsWith('video') ? 'video' : 'image',
          uploadedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-lg font-bold">
          নিউজরুম মিডিয়া লাইব্রেরি ({mediaLibrary.length})
        </h3>
        <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'আপলোড হচ্ছে...' : 'ছবি বা ভিডিও আপলোড করুন'}</span>
          <input type="file" accept="image/*,video/*" onChange={handleUpload} className="hidden" />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {mediaLibrary.map((m) => (
          <div
            key={m.id}
            className="border border-stone-200 dark:border-stone-800 rounded overflow-hidden"
          >
            <div className="aspect-[4/3] bg-stone-100 dark:bg-stone-800">
              <ResilientImage src={m.url} alt={m.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-3 space-y-2">
              <p className="font-semibold truncate">{m.title}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(m.url).catch(() => {});
                    setCopiedId(m.id);
                    showToast('ছবির লিংক কপি হয়েছে');
                    setTimeout(() => setCopiedId(null), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
                >
                  {copiedId === m.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === m.id ? 'কপি হয়েছে' : 'লিংক কপি করুন'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUseImage(m.url)}
                  className="px-2.5 py-1 rounded bg-rose-900 text-white font-semibold cursor-pointer"
                >
                  এডিটরে ব্যবহার করুন
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPhotocardStudioPanel({
  onLaunchCard,
}: {
  onLaunchCard: (art: Article) => void;
}) {
  const { allArticles } = useNews();
  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-serif text-lg font-bold">ব্র্যান্ডেড সোশ্যাল নিউজ কার্ড স্টুডিও</h3>
          <p className="text-stone-500">
            স্কয়ার, ফেসবুক, ইনস্টাগ্রাম পোর্ট্রেট বা ব্রেকিং নিউজ ফটোকার্ড তৈরি করতে যেকোনো সংবাদ নির্বাচন করুন।
          </p>
        </div>
        {allArticles[0] && (
          <button
            type="button"
            onClick={() => onLaunchCard(allArticles[0])}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>কার্ড ডিজাইনার খুলুন</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {allArticles.slice(0, 10).map((art) => (
          <div
            key={art.id}
            className="p-3 border border-stone-200 dark:border-stone-800 rounded flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="font-semibold truncate">{art.title}</p>
              <p className="text-stone-500">{art.categoryName}</p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchCard(art)}
              className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold rounded shrink-0 cursor-pointer"
            >
              কার্ড ডিজাইন করুন
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
