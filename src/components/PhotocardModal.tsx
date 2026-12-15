import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Image as ImageIcon, Megaphone, MessageSquare, Upload, X } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import { FEATURE_LABELS } from '../data/translations';
import type { Article } from '../types';
import { generateFreshUniqueShortUrl } from '../utils/shareLinks';

type CardPreset = 'square' | 'fb_landscape' | 'insta_portrait' | 'breaking';

const PRESET_DIMS: Record<CardPreset, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  fb_landscape: { width: 1200, height: 630 },
  insta_portrait: { width: 1080, height: 1350 },
  breaking: { width: 1080, height: 1080 },
};

function loadCanvasImage(src: string): Promise<HTMLImageElement | undefined> {
  if (!src) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}

function drawAlamivoEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  const scale = (radius * 2.1) / 48;
  ctx.translate(cx - 24 * scale, cy - 24 * scale);
  ctx.scale(scale, scale);

  const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Clip interior to the rounded square
  drawRoundedRect(1.2, 1.2, 45.6, 45.6, 11.5);
  const bgGrad = ctx.createRadialGradient(24, 13, 2, 24, 24, 34);
  bgGrad.addColorStop(0, '#242B3E');
  bgGrad.addColorStop(0.58, '#121622');
  bgGrad.addColorStop(1, '#07090F');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Blood-red sun glow
  const glowGrad = ctx.createRadialGradient(24, 27, 1, 24, 27, 21);
  glowGrad.addColorStop(0, 'rgba(255, 46, 46, 0.38)');
  glowGrad.addColorStop(0.55, 'rgba(220, 38, 38, 0.14)');
  glowGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(24, 27, 21, 0, Math.PI * 2);
  ctx.fill();

  // 7 bold spreading blood-red sun rays
  const rayGrad = ctx.createLinearGradient(24, 6, 24, 23);
  rayGrad.addColorStop(0, '#FF4D4D');
  rayGrad.addColorStop(1, '#D90429');
  ctx.strokeStyle = rayGrad;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  const rayCoords: Array<[number, number, number, number]> = [
    [24, 12.9, 24, 7],
    [17.48, 13.93, 15.66, 8.32],
    [30.52, 13.93, 32.34, 8.32],
    [11.6, 16.93, 8.13, 12.16],
    [36.4, 16.93, 39.87, 12.16],
    [6.93, 21.6, 3.85, 19.36],
    [41.07, 21.6, 44.15, 19.36],
  ];
  for (const [x1, y1, x2, y2] of rayCoords) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Giant bright blood-red half sun spanning from left page tip to right page tip
  ctx.beginPath();
  ctx.arc(24, 34.0, 19.2, Math.PI, 0, false);
  ctx.closePath();
  const sunGrad = ctx.createLinearGradient(24, 14, 24, 35);
  sunGrad.addColorStop(0, '#FF5252');
  sunGrad.addColorStop(0.46, '#E10600');
  sunGrad.addColorStop(1, '#990000');
  ctx.fillStyle = sunGrad;
  ctx.fill();

  const redGrad = ctx.createLinearGradient(24, 30, 24, 41);
  redGrad.addColorStop(0, '#DC2626');
  redGrad.addColorStop(0.45, '#9E0B0F');
  redGrad.addColorStop(1, '#6B0508');

  const blueGrad = ctx.createLinearGradient(24, 33, 24, 44);
  blueGrad.addColorStop(0, '#60A5FA');
  blueGrad.addColorStop(0.3, '#1D4ED8');
  blueGrad.addColorStop(0.72, '#0B38A8');
  blueGrad.addColorStop(1, '#061E6E');

  const greenGrad = ctx.createLinearGradient(24, 37, 24, 48);
  greenGrad.addColorStop(0, '#108A67');
  greenGrad.addColorStop(0.42, '#006A4E');
  greenGrad.addColorStop(1, '#004230');

  const drawFannedEdge = (
    startX: number,
    startY: number,
    c1x: number,
    c1y: number,
    c2x: number,
    c2y: number,
    endX: number,
    endY: number,
    bottomEdgeX: number,
    fill: CanvasGradient,
    lineWidth: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, endX, endY);
    ctx.lineTo(bottomEdgeX, 48);
    ctx.lineTo(startX, 48);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#0B101B';
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  // Layer 3: Blood Red (Rokto Lal)
  drawFannedEdge(24, 35.6, 18.2, 30.8, 10.6, 30.6, 4.4, 32.8, 2, redGrad, 1.3);
  drawFannedEdge(24, 35.6, 29.8, 30.8, 37.4, 30.6, 43.6, 32.8, 46, redGrad, 1.3);
  // Layer 2: Glossy Deep Blue (Chokchoke Garo Nil)
  drawFannedEdge(24, 39.0, 18.2, 34.4, 10.6, 34.2, 4.1, 36.4, 2, blueGrad, 1.2);
  drawFannedEdge(24, 39.0, 29.8, 34.4, 37.4, 34.2, 43.9, 36.4, 46, blueGrad, 1.2);
  // Layer 1: Bangladesh Flag Deep Leaf Green (#006A4E)
  drawFannedEdge(24, 42.4, 19.2, 38.2, 12.2, 37.4, 4.0, 39.8, 2, greenGrad, 1.25);
  drawFannedEdge(24, 42.4, 28.8, 38.2, 35.8, 37.4, 44.0, 39.8, 46, greenGrad, 1.25);

  // Botanical Tree-Leaf Midrib & Side Veins
  ctx.strokeStyle = 'rgba(167, 243, 208, 0.86)';
  ctx.lineCap = 'round';
  const drawQuadVein = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.lineWidth = w;
    ctx.stroke();
  };
  const drawLineVein = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineWidth = w;
    ctx.stroke();
  };
  drawQuadVein(23.1, 45.2, 15.0, 41.4, 5.4, 40.4, 0.95);
  drawLineVein(18.6, 43.3, 16.4, 40.4, 0.72);
  drawLineVein(14.2, 41.8, 12.0, 39.4, 0.72);
  drawLineVein(9.8, 40.9, 8.0, 39.2, 0.68);
  drawLineVein(16.4, 42.7, 14.8, 45.4, 0.65);
  drawLineVein(11.8, 41.4, 10.2, 44.0, 0.65);

  drawQuadVein(24.9, 45.2, 33.0, 41.4, 42.6, 40.4, 0.95);
  drawLineVein(29.4, 43.3, 31.6, 40.4, 0.72);
  drawLineVein(33.8, 41.8, 36.0, 39.4, 0.72);
  drawLineVein(38.2, 40.9, 40.0, 39.2, 0.68);
  drawLineVein(31.6, 42.7, 33.2, 45.4, 0.65);
  drawLineVein(36.2, 41.4, 37.8, 44.0, 0.65);

  ctx.restore();

  // Outer rounded-square border drawn cleanly over clip
  drawRoundedRect(1.2, 1.2, 45.6, 45.6, 11.5);
  const rimGrad = ctx.createLinearGradient(2, 2, 46, 46);
  rimGrad.addColorStop(0, 'rgba(251, 191, 36, 0.86)');
  rimGrad.addColorStop(0.52, 'rgba(217, 32, 39, 0.92)');
  rimGrad.addColorStop(1, 'rgba(71, 85, 105, 0.72)');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

export function PhotocardModal({
  article,
  onClose,
}: {
  article: Article;
  onClose: () => void;
}) {
  const { settings, adSlots, showToast, langMeta, t, fmtDigits, language } = useNews();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const sponsorFileRef = useRef<HTMLInputElement | null>(null);

  const fx = FEATURE_LABELS[language] || FEATURE_LABELS.en;
  const activeSponsors = useMemo(
    () => adSlots.filter((s) => s.isEnabled && Boolean(s.imageUrl)),
    [adSlots]
  );

  const presetLabels: Record<CardPreset, string> = {
    square: t.presetSquare,
    fb_landscape: t.presetFacebook,
    insta_portrait: t.presetPortrait,
    breaking: t.presetBreaking,
  };

  const [preset, setPreset] = useState<CardPreset>(article.isBreaking ? 'breaking' : 'square');
  const [headline, setHeadline] = useState(article.title);
  const [categoryLabel, setCategoryLabel] = useState(article.categoryName);
  const [customImage, setCustomImage] = useState<string>(article.featuredImage);
  const [footerNote, setFooterNote] = useState(`${settings.siteName} · alamivo.com`);
  const [showCommentsCta, setShowCommentsCta] = useState(true);
  const [commentsCtaText, setCommentsCtaText] = useState(fx.detailsInCommentsDefault);
  const [useSponsorAd, setUseSponsorAd] = useState(false);
  const [selectedSponsorId, setSelectedSponsorId] = useState<string>(
    activeSponsors[0]?.id || ''
  );
  const [customSponsorImage, setCustomSponsorImage] = useState<string>('');

  useEffect(() => {
    setCommentsCtaText(fx.detailsInCommentsDefault);
  }, [fx.detailsInCommentsDefault]);

  const selectedSponsor = useMemo(
    () => activeSponsors.find((s) => s.id === selectedSponsorId) || activeSponsors[0],
    [activeSponsors, selectedSponsorId]
  );

  const activeSponsorImageUrl = useSponsorAd
    ? customSponsorImage || selectedSponsor?.imageUrl || ''
    : '';

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { width, height } = PRESET_DIMS[preset];
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawCard = (mainImg?: HTMLImageElement, sponsorImg?: HTMLImageElement) => {
      if (cancelled) return;

      // Background
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, width, height);

      if (mainImg) {
        const scale = Math.max(width / mainImg.width, height / mainImg.height);
        const w = mainImg.width * scale;
        const h = mainImg.height * scale;
        ctx.drawImage(mainImg, (width - w) / 2, (height - h) / 2, w, h);
      }

      // Scrim gradient
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, 'rgba(12, 14, 18, 0.58)');
      grad.addColorStop(0.42, 'rgba(12, 14, 18, 0.38)');
      grad.addColorStop(1, 'rgba(12, 14, 18, 0.97)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const pad = Math.round(width * 0.058);

      // Top Brand Header Lockup with Website Logo Emblem + Larger Stylish Wordmark + Centered Tagline with Dual Red Rules
      const emblemRadius = preset === 'fb_landscape' ? 25 : 29;
      const emblemCx = pad + emblemRadius + 2;
      const emblemCy = pad + emblemRadius + 2;
      drawAlamivoEmblem(ctx, emblemCx, emblemCy, emblemRadius);

      const brandTextX = emblemCx + emblemRadius + 16;
      const wordSize = preset === 'fb_landscape' ? 37 : 44;
      ctx.font = `900 ${wordSize}px "Cinzel", Georgia, serif`;
      ctx.textAlign = 'left';
      const fullWordWidth =
        language === 'en'
          ? ctx.measureText('ALAM').width + ctx.measureText('IVO').width
          : ctx.measureText(settings.siteName).width;

      if (language === 'en') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('ALAM', brandTextX, pad + 34);
        const alamW = ctx.measureText('ALAM').width;
        ctx.fillStyle = '#FB7185';
        ctx.fillText('IVO', brandTextX + alamW, pad + 34);
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(settings.siteName, brandTextX, pad + 34);
      }

      ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
      const tagText = settings.siteTagline;
      const tagW = ctx.measureText(tagText).width;
      const lockupW = Math.max(fullWordWidth, tagW + 32);
      const lockupCenterX = brandTextX + lockupW / 2;
      const tagY = pad + 51;
      const barGap = 7;
      const barLen = Math.max(12, (lockupW - tagW) / 2 - barGap);

      ctx.fillStyle = '#EF4444';
      ctx.fillRect(lockupCenterX - tagW / 2 - barGap - barLen, tagY - 5, barLen, 2);
      ctx.fillRect(lockupCenterX + tagW / 2 + barGap, tagY - 5, barLen, 2);

      ctx.fillStyle = '#E2E8F0';
      ctx.textAlign = 'center';
      ctx.fillText(tagText, lockupCenterX, tagY);
      ctx.textAlign = 'left';

      // Subtle crimson-to-transparent editorial brand rule beneath header lockup
      const ruleGrad = ctx.createLinearGradient(pad, 0, width - pad, 0);
      ruleGrad.addColorStop(0, '#D92027');
      ruleGrad.addColorStop(0.55, 'rgba(255,255,255,0.28)');
      ruleGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = ruleGrad;
      ctx.fillRect(pad, pad + emblemRadius * 2 + 12, width - pad * 2, 2.5);

      const footerHeight = 68;
      const hasSponsorImage = Boolean(useSponsorAd && sponsorImg);
      const sponsorStripH = hasSponsorImage ? (preset === 'fb_landscape' ? 84 : 112) : 0;
      const ctaStripH = showCommentsCta && commentsCtaText.trim() ? (preset === 'fb_landscape' ? 68 : 80) : 0;
      const bottomOccupied = footerHeight + sponsorStripH + ctaStripH + 22;

      // Breaking or Category Tag
      const tagBaseY = Math.min(height * 0.48, height - bottomOccupied - 230);
      if (preset === 'breaking') {
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(pad, tagBaseY - 38, 240, 38);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(t.breaking.toUpperCase(), pad + 14, tagBaseY - 12);
      } else {
        ctx.fillStyle = '#FBBF24';
        ctx.font = 'bold 21px sans-serif';
        ctx.fillText(categoryLabel.toUpperCase(), pad, tagBaseY);
      }

      // Wrapped Headline
      ctx.fillStyle = '#F8FAFC';
      const fontSize = preset === 'fb_landscape' ? 34 : 42;
      ctx.font = `bold ${fontSize}px Georgia, serif`;
      const words = headline.split(/\s+/);
      const lines: string[] = [];
      let line = '';
      const maxTextWidth = width - pad * 2;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxTextWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      let y = tagBaseY + (preset === 'fb_landscape' ? 46 : 52);
      for (const l of lines.slice(0, 4)) {
        ctx.fillText(l, pad, y);
        y += fontSize * 1.24;
      }

      // Prominent Big "Details in Comments" Banner on Card
      if (ctaStripH > 0) {
        const ctaY = height - footerHeight - sponsorStripH - ctaStripH - 12;
        const boxW = width - pad * 2;
        ctx.fillStyle = '#D92027';
        ctx.fillRect(pad, ctaY, boxW, ctaStripH);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 4;
        ctx.strokeRect(pad, ctaY, boxW, ctaStripH);

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        const ctaFontSize = preset === 'fb_landscape' ? 30 : 36;
        ctx.font = `900 ${ctaFontSize}px sans-serif`;
        ctx.fillText(
          commentsCtaText.trim(),
          width / 2,
          ctaY + ctaStripH / 2 + ctaFontSize * 0.34,
          boxW - 32
        );
        ctx.textAlign = 'left';
      }

      // Image-Only Sponsor Banner Strip on Card (no sponsor text overlaid)
      if (hasSponsorImage && sponsorImg) {
        const spY = height - footerHeight - sponsorStripH;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, spY, width, sponsorStripH);
        ctx.clip();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, spY, width, sponsorStripH);

        const scale = Math.max(width / sponsorImg.width, sponsorStripH / sponsorImg.height);
        const drawW = sponsorImg.width * scale;
        const drawH = sponsorImg.height * scale;
        ctx.drawImage(
          sponsorImg,
          (width - drawW) / 2,
          spY + (sponsorStripH - drawH) / 2,
          drawW,
          drawH
        );
        ctx.restore();

        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(0, spY, width, 2);
      }

      // Branded Footer Bar with Mini Website Logo Mark
      ctx.fillStyle = '#881337';
      ctx.fillRect(0, height - footerHeight, width, footerHeight);
      drawAlamivoEmblem(ctx, pad + 16, height - footerHeight / 2, 15);
      ctx.fillStyle = '#FECDD3';
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(footerNote, pad + 44, height - 27);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FBBF24';
      ctx.font = '600 17px sans-serif';
      ctx.fillText(
        fmtDigits(
          new Date(article.publishedAt).toLocaleDateString(langMeta.locale, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        ),
        width - pad,
        height - 27
      );
      ctx.textAlign = 'left';
    };

    void Promise.all([
      loadCanvasImage(customImage),
      activeSponsorImageUrl ? loadCanvasImage(activeSponsorImageUrl) : Promise.resolve(undefined),
    ]).then(([mainImg, spImg]) => {
      drawCard(mainImg, spImg);
    });

    return () => {
      cancelled = true;
    };
  }, [
    preset,
    headline,
    categoryLabel,
    customImage,
    footerNote,
    showCommentsCta,
    commentsCtaText,
    useSponsorAd,
    activeSponsorImageUrl,
    article.publishedAt,
    settings.siteName,
    settings.siteTagline,
    langMeta.locale,
    t.breaking,
    fmtDigits,
    language,
  ]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCustomImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSponsorImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomSponsorImage(reader.result);
        setUseSponsorAd(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `alamivo-card-${article.id}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    showToast(t.photocardDownloadedToast);
  };

  const handleCopyPost = async () => {
    const shortSafeLink = await generateFreshUniqueShortUrl(article.id, language);
    const tags = Array.from(
      new Set([
        settings.siteName.replace(/\s+/g, ''),
        article.categoryName.replace(/\s+/g, ''),
        ...article.tags.map((tg) => tg.replace(/\s+/g, '')),
      ])
    )
      .filter(Boolean)
      .slice(0, 7)
      .map((tag) => `#${tag}`)
      .join(' ');
    const post = `${headline}\n\n${article.excerpt}\n\n${commentsCtaText}\n${t.readFullStoryPrefix}: ${shortSafeLink}\n\n${tags}`;
    navigator.clipboard?.writeText(post).catch(() => {});
    showToast(fx.autoPostCopiedToast);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#D92027] dark:text-rose-400" />
            <h2 className="font-serif text-xl font-bold text-stone-950 dark:text-white">
              {t.photocardStudioTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-3.5 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300 block">
                {t.formatPreset}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(PRESET_DIMS) as CardPreset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreset(key)}
                    className={`px-3 py-2 rounded font-semibold text-left border cursor-pointer ${
                      preset === key
                        ? 'bg-[#D92027] text-white border-[#D92027]'
                        : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {presetLabels[key]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 dark:text-stone-300 block">
                {t.headlineLabel}
              </label>
              <textarea
                rows={3}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-stone-700 dark:text-stone-300 block">
                  {t.categoryTagLabel}
                </label>
                <input
                  type="text"
                  value={categoryLabel}
                  onChange={(e) => setCategoryLabel(e.target.value)}
                  className="w-full rounded border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-stone-700 dark:text-stone-300 block">
                  {t.footerStripLabel}
                </label>
                <input
                  type="text"
                  value={footerNote}
                  onChange={(e) => setFooterNote(e.target.value)}
                  className="w-full rounded border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
              </div>
            </div>

            {/* Big Prominent "Details in Comments" Banner Option */}
            <div className="p-3 rounded border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 space-y-2">
              <label className="flex items-center justify-between gap-2 font-bold text-[#D92027] dark:text-rose-300 cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{fx.detailsInCommentsTitle}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showCommentsCta}
                  onChange={(e) => setShowCommentsCta(e.target.checked)}
                  className="accent-[#D92027] w-4 h-4 cursor-pointer"
                />
              </label>
              {showCommentsCta && (
                <input
                  type="text"
                  value={commentsCtaText}
                  onChange={(e) => setCommentsCtaText(e.target.value)}
                  className="w-full rounded border border-rose-300 dark:border-rose-800 bg-white dark:bg-stone-900 px-2.5 py-1.5 font-bold text-stone-950 dark:text-white"
                />
              )}
            </div>

            {/* Image-Only Sponsor Banner Ad Selection / Upload */}
            <div className="p-3 rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 space-y-2.5">
              <label className="flex items-center justify-between gap-2 font-bold text-amber-900 dark:text-amber-300 cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>{fx.sponsorAdOnCard}</span>
                </span>
                <input
                  type="checkbox"
                  checked={useSponsorAd}
                  onChange={(e) => setUseSponsorAd(e.target.checked)}
                  className="accent-amber-600 w-4 h-4 cursor-pointer"
                />
              </label>
              {useSponsorAd && (
                <div className="space-y-2">
                  {activeSponsors.length > 0 && (
                    <select
                      value={customSponsorImage ? '__custom__' : selectedSponsor?.id || ''}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          sponsorFileRef.current?.click();
                        } else {
                          setCustomSponsorImage('');
                          setSelectedSponsorId(e.target.value);
                        }
                      }}
                      className="w-full rounded border border-amber-300 dark:border-amber-800 bg-white dark:bg-stone-900 px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {activeSponsors.map((slot) => (
                        <option key={slot.id} value={slot.id}>
                          {slot.name}
                        </option>
                      ))}
                      {customSponsorImage && (
                        <option value="__custom__">{t.customPhoto}</option>
                      )}
                    </select>
                  )}

                  <input
                    ref={sponsorFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSponsorImageUpload}
                    className="hidden"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => sponsorFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-amber-300 dark:border-amber-800 bg-white dark:bg-stone-900 font-semibold text-amber-900 dark:text-amber-200 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{t.customPhoto}</span>
                    </button>
                    {customSponsorImage && (
                      <button
                        type="button"
                        onClick={() => setCustomSponsorImage('')}
                        className="px-2 py-1.5 rounded border border-stone-300 dark:border-stone-700 text-[11px] font-semibold cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {activeSponsorImageUrl && (
                    <div className="rounded overflow-hidden border border-amber-300/80 dark:border-amber-800/80 bg-stone-900">
                      <img
                        src={activeSponsorImageUrl}
                        alt=""
                        className="w-full h-14 object-cover"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.customPhoto}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyPost}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{t.copyPostTags}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#D92027] hover:bg-[#b81b21] text-white font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.downloadPng}</span>
              </button>
            </div>
          </div>

          {/* Live Canvas Preview */}
          <div className="lg:col-span-7 bg-stone-100 dark:bg-stone-950 rounded p-4 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[560px] w-auto h-auto rounded shadow-md"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
