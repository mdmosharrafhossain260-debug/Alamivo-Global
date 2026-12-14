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
import type {
  AdSlot,
  AffiliateLink,
  Article,
  BreakingNewsItem,
  Category,
  HomepageSection,
  Reporter,
  SectionLayoutType,
  StaffRoleKey,
} from '../../types';
import { ResilientImage } from '../ResilientImage';

async function uploadFileToServer(file: File, folder = 'general'): Promise<string | null> {
  if (file.size > 40 * 1024 * 1024) {
    throw new Error('File size must be under 40 MB');
  }
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/upload-media', {
    method: 'POST',
    headers,
    body: JSON.stringify({ fileName: file.name, dataUrl: base64, folder }),
  });
  if (!res.ok) throw new Error('Upload failed');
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
          Add New Ticker Alert (12-Hour Auto-Expire Window)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter News Alert headline..."
            className="md:col-span-6 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <select
            value={articleId}
            onChange={(e) => setArticleId(e.target.value)}
            className="md:col-span-4 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
          >
            <option value="">Optional: Link to Article</option>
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
            title="Priority #"
          />
          <button
            type="submit"
            className="md:col-span-1 px-3 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
          >
            Add Alert
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">Ticker Queue ({breakingNews.length})</h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {breakingNews.map((item) => (
            <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="font-semibold text-sm text-stone-950 dark:text-white">{item.title}</p>
                <p className="text-stone-500">
                  Priority #{item.priority} · {item.isActive ? 'Live on Ticker' : 'Paused'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void saveBreakingNews({ ...item, isActive: !item.isActive })}
                  className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                >
                  {item.isActive ? 'Pause' : 'Activate'}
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
        showToast('Reporter photo uploaded');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed');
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
              {editingId ? 'Edit Reporter & Staff Access' : 'Add Reporter (Protibedok) & Staff Role'}
            </h3>
            {editingId && (
              <button type="button" onClick={resetForm} className="underline cursor-pointer">
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tariq Mahmud"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Senior Correspondent"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={beat}
              onChange={(e) => setBeat(e.target.value)}
              placeholder="Beat (e.g. Politics / World)"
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
              placeholder="Login Username (e.g. tariq.editor)"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editingId ? 'Leave blank to keep password' : 'Password (min 6 chars)'}
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRoleKey)}
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            >
              {(Object.keys(STAFF_ROLES) as StaffRoleKey[]).map((rk) => (
                <option key={rk} value={rk}>
                  {STAFF_ROLES[rk].label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="Photo URL or upload..."
                className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
              <label className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold shrink-0">
                Upload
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
              <span>Active in Newsroom Roster & Login Enabled</span>
            </label>
          </div>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Reporter Bio / Credentials..."
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
          >
            {editingId ? 'Update Reporter' : 'Save Reporter'}
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          Newsroom Reporters & Correspondents ({reporters.length})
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
                      @{r.username} · {r.role ? STAFF_ROLES[r.role]?.label : 'Staff'}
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
                  Use Byline
                </button>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(r)}
                      className="px-2.5 py-1 rounded border border-stone-200 dark:border-stone-700 cursor-pointer"
                    >
                      Edit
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
      showToast(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const affiliatesEnabled = settings.showAffiliates === true;

  return (
    <div className="space-y-6 text-xs">
      {/* Master Affiliate Visibility Switch (Default OFF) */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold">
            Affiliate Option Display (Master On/Off Switch)
          </h3>
          <p className="text-stone-500">
            Status:{' '}
            <strong className={affiliatesEnabled ? 'text-emerald-600' : 'text-stone-600 dark:text-stone-400'}>
              {affiliatesEnabled ? 'ON — Visible on Header & Articles' : 'OFF — Completely Hidden on Portal'}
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
          {affiliatesEnabled ? 'Affiliate Display: ON (Click to Turn Off)' : 'Affiliate Display: OFF (Click to Turn On)'}
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold">
            {editingId ? 'Edit Affiliate Link' : 'Add Any Website Affiliate Link'}
          </h3>
          {editingId && (
            <button type="button" onClick={reset} className="underline cursor-pointer">
              Reset
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Global Market Intelligence Report"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            placeholder="Amazon / Custom Site"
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
            placeholder="Price / Deal Label"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            placeholder="Badge Text"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <input
            type="text"
            value={ctaText}
            onChange={(e) => setCtaText(e.target.value)}
            placeholder="Button CTA"
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Categories:</span>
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
                {cid}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={customShareTitle}
            onChange={(e) => setCustomShareTitle(e.target.value)}
            placeholder="Custom share headline..."
            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Product Image URL"
              className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <label className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold">
              Upload Photo
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        </div>
        <textarea
          rows={2}
          value={customShareBody}
          onChange={(e) => setCustomShareBody(e.target.value)}
          placeholder="Custom promo caption shown inside articles and social shares..."
          className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
        >
          {editingId ? 'Update Affiliate Link' : 'Save Affiliate Link'}
        </button>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          Managed Affiliate Links ({affiliateLinks.length})
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {affiliateLinks.map((aff) => (
            <div key={aff.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="font-bold text-sm">{aff.title}</p>
                <p className="text-stone-500">
                  {aff.platform} · {aff.priceText || 'Offer'} · Clicks: {aff.clicks || 0} ·
                  Categories: {aff.targetCategories.join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const msg = `${aff.customShareTitle || aff.title}\n${aff.customShareBody || ''}\n${aff.productUrl}`;
                    navigator.clipboard?.writeText(msg).catch(() => {});
                    showToast('Customized affiliate share package copied!');
                  }}
                  className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                >
                  Copy Share Post
                </button>
                <button
                  type="button"
                  onClick={() => void saveAffiliate({ ...aff, isActive: !aff.isActive })}
                  className="px-2.5 py-1.5 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
                >
                  {aff.isActive ? 'Pause' : 'Activate'}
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
          {editingId ? 'Edit Category' : 'Add Category'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Climate & Science"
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
            <span>Show in Navigation Bar</span>
          </label>
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Category description..."
          className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer"
        >
          {editingId ? 'Update Category' : 'Save Category'}
        </button>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          All Portal Categories ({categories.length})
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {categories.map((cat) => (
            <div key={cat.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm">
                  #{cat.order} · {cat.name} ({cat.postCount || 0})
                </p>
                <p className="text-stone-500">
                  /{cat.slug} · {cat.isActive ? 'Visible' : 'Hidden'}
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
                  Edit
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
          <h3 className="font-serif text-lg font-bold">Edit Section: {editing.title}</h3>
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
              <option value="hero">Hero Lead</option>
              <option value="category_grid">Category Grid</option>
              <option value="category_split">Category Split</option>
              <option value="two_column_cards">Two-Column Cards</option>
              <option value="trending">Trending Strip</option>
              <option value="opinion">Opinion Columns</option>
              <option value="photo_gallery">Photo Gallery</option>
              <option value="video">Video Showcase</option>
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
              <span>Section Enabled</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(editing.adEnabled)}
                onChange={(e) => setEditing({ ...editing, adEnabled: e.target.checked })}
                className="accent-rose-800"
              />
              <span>Show Banner Ad Below</span>
            </label>
            <button
              type="button"
              onClick={async () => {
                await saveHomepageSection(editing);
                setEditing(null);
              }}
              className="px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer ml-auto"
            >
              Save Section
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          Homepage Sections Order & Layout ({ordered.length})
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {ordered.map((sec, idx) => (
            <div key={sec.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm">{sec.title}</p>
                <p className="text-stone-500">
                  Type: {sec.type} · Posts: {sec.postCount} ·{' '}
                  {sec.isEnabled ? 'Enabled' : 'Hidden'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void move(sec, -1)}
                  className="p-1.5 border border-stone-200 dark:border-stone-700 rounded disabled:opacity-40 cursor-pointer"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === ordered.length - 1}
                  onClick={() => void move(sec, 1)}
                  className="p-1.5 border border-stone-200 dark:border-stone-700 rounded disabled:opacity-40 cursor-pointer"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(sec)}
                  className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                >
                  Configure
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
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<AdSlot | null>(null);

  const filtered = adSlots.filter((s) => {
    if (filter === 'enabled' && !s.isEnabled) return false;
    if (filter === 'disabled' && s.isEnabled) return false;
    if (
      filter === 'entry' &&
      !['AD-VIDEO-INTRO', 'AD-NOTIF-1', 'AD-NOTIF-2'].includes(s.id)
    ) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (q) {
      return (
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q)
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
        showToast(isVideo ? 'Video ad creative uploaded' : 'Ad image uploaded');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Master Switch */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold">
            Global Website Ads Control (Master Switch)
          </h3>
          <p className="text-stone-500">
            Status:{' '}
            <strong className={settings.allAdsEnabled ? 'text-emerald-600' : 'text-rose-700'}>
              {settings.allAdsEnabled ? 'ALL WEBSITE ADS ACTIVE' : 'ALL WEBSITE ADS PAUSED (Master OFF)'}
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
          {settings.allAdsEnabled ? 'All Ads: ON (Click to Turn Off)' : 'All Ads: OFF (Click to Turn On)'}
        </button>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await saveAdSlot(editing);
            setEditing(null);
          }}
          className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-serif text-base font-bold">
              Configure Ad Slot: {editing.id} ({editing.position})
            </h4>
            <button type="button" onClick={() => setEditing(null)} className="underline cursor-pointer">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="Slot Name / Headline"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={editing.adText || ''}
              onChange={(e) => setEditing({ ...editing, adText: e.target.value })}
              placeholder="Ad Copy / Description"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editing.imageUrl || ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="Creative Image / Poster URL"
                className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
              <label className="px-3 py-2 border border-stone-300 dark:border-stone-700 rounded cursor-pointer font-semibold">
                Upload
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
              placeholder="Target Click URL"
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          {editing.adType === 'video' && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editing.videoUrl || ''}
                onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                placeholder="Video URL (MP4 / YouTube) or Upload Video..."
                className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
              <label className="px-3 py-2 border border-stone-300 dark:border-stone-700 rounded cursor-pointer font-semibold">
                Upload Video
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => void handleUpload(e, true)}
                  className="hidden"
                />
              </label>
            </div>
          )}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={editing.isEnabled}
                onChange={(e) => setEditing({ ...editing, isEnabled: e.target.checked })}
                className="accent-rose-800"
              />
              <span>Ad Slot Enabled</span>
            </label>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer"
            >
              Save Ad Placement
            </button>
          </div>
        </form>
      )}

      {/* Filter & List */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(
              [
                ['all', `All Slots (${adSlots.length})`],
                ['entry', 'Entry Video & Notifs'],
                ['enabled', 'Active Only'],
                ['disabled', 'Paused Only'],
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
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search AD slot ID, position, or copy..."
            className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent w-64"
          />
        </div>

        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {filtered.map((slot) => (
            <div key={slot.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold">
                  <span className="font-mono text-rose-800 dark:text-rose-400 mr-2">{slot.id}</span>
                  {slot.name}
                </p>
                <p className="text-stone-500">
                  Position: {slot.position} · {slot.isEnabled ? 'Active' : 'Off'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void saveAdSlot({ ...slot, isEnabled: !slot.isEnabled })}
                  className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
                >
                  {slot.isEnabled ? 'Pause' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(slot)}
                  className="px-3 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer"
                >
                  Edit Ad
                </button>
              </div>
            </div>
          ))}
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
          Reader Comments Moderation ({comments.length})
        </h3>
        <div className="flex items-center gap-2">
          {(
            [
              ['all', 'All Comments'],
              ['approved', 'Approved'],
              ['pending', 'On Hold / Pending'],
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
                {c.authorName} · <span className="text-stone-500">Story: {c.articleTitle || c.articleId}</span>
              </span>
              <span className="font-mono uppercase text-[11px]">{c.status}</span>
            </div>
            <p className="text-stone-700 dark:text-stone-300">{c.content}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void moderateComment(c.id, 'approved')}
                className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => void moderateComment(c.id, 'pending')}
                className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
              >
                Put On Hold
              </button>
              <button
                type="button"
                onClick={() => void deleteComment(c.id)}
                className="px-2.5 py-1 rounded text-rose-700 hover:underline cursor-pointer ml-auto"
              >
                Delete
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
          <h3 className="font-serif text-lg font-bold">Print & Digital E-Paper Metadata</h3>
          <button
            type="button"
            onClick={() => navigate('epaper')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold rounded cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Open Broadsheet</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="font-semibold block">Edition Name</label>
            <input
              type="text"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Volume</label>
            <input
              type="text"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Issue</label>
            <input
              type="text"
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Cover Price</label>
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
          Save E-Paper Config
        </button>
      </form>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          Today’s Front-Page Stories Ready for Print
        </h3>
        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {articles.slice(0, 6).map((art, idx) => (
            <div key={art.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  Column Slot #{idx + 1} · {art.title}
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
                Edit Copy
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
      showToast(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-lg font-bold">
          Newsroom Media Library ({mediaLibrary.length})
        </h3>
        <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload Media Asset'}</span>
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
                    showToast('Image URL copied');
                    setTimeout(() => setCopiedId(null), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
                >
                  {copiedId === m.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === m.id ? 'Copied' : 'Copy URL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUseImage(m.url)}
                  className="px-2.5 py-1 rounded bg-rose-900 text-white font-semibold cursor-pointer"
                >
                  Use in Editor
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
          <h3 className="font-serif text-lg font-bold">Branded Social News Card Studio</h3>
          <p className="text-stone-500">
            Select any dispatch to generate Square, Facebook, Instagram Portrait, or Breaking News graphics.
          </p>
        </div>
        {allArticles[0] && (
          <button
            type="button"
            onClick={() => onLaunchCard(allArticles[0])}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 text-white font-semibold rounded cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Launch Card Designer</span>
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
              Design Card
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
