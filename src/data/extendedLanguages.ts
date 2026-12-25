import type { LanguageMeta } from '../types';
import type { CategoryTranslation, ExtraFeatureLabels, UiStrings } from './translations';

export type ExtendedLanguageCode =
  | 'vi'
  | 'fa'
  | 'th'
  | 'pl'
  | 'uk'
  | 'ms'
  | 'nl'
  | 'ro'
  | 'el'
  | 'sv'
  | 'cs'
  | 'hu'
  | 'he'
  | 'da'
  | 'fi'
  | 'no';

export const EXTENDED_LANGUAGES: LanguageMeta[] = [
  {
    code: 'vi',
    shortCode: 'VI',
    englishName: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    locale: 'vi-VN',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Khám phá vượt ra ngoài điều chưa biết',
    publisherName: 'Tập đoàn Truyền thông ALAMIVO',
    siteDescription: 'ALAMIVO — Báo chí số độc lập toàn cầu và quốc gia. Điều tra, kinh tế, thế giới, công nghệ và văn hóa.',
    headerNoticeText: 'Phiên bản Số & Báo in ALAMIVO: Khám phá vượt ra ngoài điều chưa biết.',
  },
  {
    code: 'fa',
    shortCode: 'FA',
    englishName: 'Persian',
    nativeName: 'فارسی',
    locale: 'fa-IR',
    dir: 'rtl',
    brandName: 'آلامیوو',
    tagline: 'فراتر از ناشناخته‌ها کاوش کنید',
    publisherName: 'گروه رسانه‌ای آلامیوو',
    siteDescription: 'آلامیوو — روزنامه‌نگاری دیجیتال مستقل جهانی و ملی. گزارش‌های تحقیقی، اقتصاد، جهان، فناوری و فرهنگ.',
    headerNoticeText: 'نسخه دیجیتال و چاپی آلامیوو: فراتر از ناشناخته‌ها کاوش کنید.',
  },
  {
    code: 'th',
    shortCode: 'TH',
    englishName: 'Thai',
    nativeName: 'ไทย',
    locale: 'th-TH',
    dir: 'ltr',
    brandName: 'อาลามิโว',
    tagline: 'สำรวจเหนือความไม่รู้',
    publisherName: 'เครือสื่ออาลามิโว',
    siteDescription: 'อาลามิโว — สื่อดิจิทัลอิสระระดับโลกและระดับชาติ ข่าวเจาะลึก เศรษฐกิจ ต่างประเทศ เทคโนโลยี และวัฒนธรรม',
    headerNoticeText: 'ฉบับดิจิทัลและสิ่งพิมพ์อาลามิโว: สำรวจเหนือความไม่รู้',
  },
  {
    code: 'pl',
    shortCode: 'PL',
    englishName: 'Polish',
    nativeName: 'Polski',
    locale: 'pl-PL',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Odkrywaj poza tym, co nieznane',
    publisherName: 'Grupa Medialna ALAMIVO',
    siteDescription: 'ALAMIVO — Niezależne globalne i krajowe dziennikarstwo cyfrowe. Śledztwa, gospodarka, świat, technologie i kultura.',
    headerNoticeText: 'Wydanie cyfrowe i drukowane ALAMIVO: Odkrywaj poza tym, co nieznane.',
  },
  {
    code: 'uk',
    shortCode: 'UK',
    englishName: 'Ukrainian',
    nativeName: 'Українська',
    locale: 'uk-UA',
    dir: 'ltr',
    brandName: 'АЛАМІВО',
    tagline: 'Досліджуйте за межами невідомого',
    publisherName: 'Медіагрупа АЛАМІВО',
    siteDescription: 'АЛАМІВО — Незалежна глобальна та національна цифрова журналістика. Розслідування, економіка, світ, технології та культура.',
    headerNoticeText: 'Цифрове та друковане видання АЛАМІВО: Досліджуйте за межами невідомого.',
  },
  {
    code: 'ms',
    shortCode: 'MS',
    englishName: 'Malay',
    nativeName: 'Bahasa Melayu',
    locale: 'ms-MY',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Terokai Melampaui Yang Tidak Diketahui',
    publisherName: 'Kumpulan Media ALAMIVO',
    siteDescription: 'ALAMIVO — Kewartawanan digital bebas global dan nasional. Siasatan, ekonomi, dunia, teknologi dan budaya.',
    headerNoticeText: 'Edisi Digital & Cetak ALAMIVO: Terokai Melampaui Yang Tidak Diketahui.',
  },
  {
    code: 'nl',
    shortCode: 'NL',
    englishName: 'Dutch',
    nativeName: 'Nederlands',
    locale: 'nl-NL',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Ontdek voorbij het onbekende',
    publisherName: 'ALAMIVO Mediagroep',
    siteDescription: 'ALAMIVO — Onafhankelijke mondiale en nationale digitale journalistiek. Onderzoek, economie, buitenland, technologie en cultuur.',
    headerNoticeText: 'Digitale & Gedrukte Editie ALAMIVO: Ontdek voorbij het onbekende.',
  },
  {
    code: 'ro',
    shortCode: 'RO',
    englishName: 'Romanian',
    nativeName: 'Română',
    locale: 'ro-RO',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Explorează dincolo de necunoscut',
    publisherName: 'Grupul Media ALAMIVO',
    siteDescription: 'ALAMIVO — Jurnalism digital independent global și național. Investigații, economie, extern, tehnologie și cultură.',
    headerNoticeText: 'Ediția Digitală & Tipărită ALAMIVO: Explorează dincolo de necunoscut.',
  },
  {
    code: 'el',
    shortCode: 'EL',
    englishName: 'Greek',
    nativeName: 'Ελληνικά',
    locale: 'el-GR',
    dir: 'ltr',
    brandName: 'ΑΛΑΜΙΒΟ',
    tagline: 'Εξερευνήστε πέρα από το άγνωστο',
    publisherName: 'Όμιλος ΜΜΕ ΑΛΑΜΙΒΟ',
    siteDescription: 'ΑΛΑΜΙΒΟ — Ανεξάρτητη διεθνής και εθνική ψηφιακή δημοσιογραφία. Έρευνες, οικονομία, κόσμος, τεχνολογία και πολιτισμός.',
    headerNoticeText: 'Ψηφιακή & Έντυπη Έκδοση ΑΛΑΜΙΒΟ: Εξερευνήστε πέρα από το άγνωστο.',
  },
  {
    code: 'sv',
    shortCode: 'SV',
    englishName: 'Swedish',
    nativeName: 'Svenska',
    locale: 'sv-SE',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Utforska bortom det okända',
    publisherName: 'ALAMIVO Mediegrupp',
    siteDescription: 'ALAMIVO — Oberoende global och nationell digital journalistik. Granskningar, ekonomi, världen, teknik och kultur.',
    headerNoticeText: 'Digital & Tryckt Upplaga ALAMIVO: Utforska bortom det okända.',
  },
  {
    code: 'cs',
    shortCode: 'CS',
    englishName: 'Czech',
    nativeName: 'Čeština',
    locale: 'cs-CZ',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Objevujte za hranicí neznámého',
    publisherName: 'Mediální skupina ALAMIVO',
    siteDescription: 'ALAMIVO — Nezávislá globální i národní digitální žurnalistika. Investigace, ekonomika, svět, technologie a kultura.',
    headerNoticeText: 'Digitální a tištěné vydání ALAMIVO: Objevujte za hranicí neznámého.',
  },
  {
    code: 'hu',
    shortCode: 'HU',
    englishName: 'Hungarian',
    nativeName: 'Magyar',
    locale: 'hu-HU',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Fedezze fel az ismeretlenen túlt',
    publisherName: 'ALAMIVO Médiacsoport',
    siteDescription: 'ALAMIVO — Független globális és hazai digitális újságírás. Oknyomozás, gazdaság, nagyvilág, technológia és kultúra.',
    headerNoticeText: 'Digitális és nyomtatott kiadás ALAMIVO: Fedezze fel az ismeretlenen túlt.',
  },
  {
    code: 'he',
    shortCode: 'HE',
    englishName: 'Hebrew',
    nativeName: 'עברית',
    locale: 'he-IL',
    dir: 'rtl',
    brandName: 'אלמיבו',
    tagline: 'חקרו מעבר ללא נודע',
    publisherName: 'קבוצת המדיה אלמיבו',
    siteDescription: 'אלמיבו — עיתונות דיגיטלית עצמאית עולמית וארצית. תחקירים, כלכלה, חדשות חוץ, טכנולוגיה ותרבות.',
    headerNoticeText: 'מהדורה דיגיטלית ומודפסת אלמיבו: חקרו מעבר ללא נודע.',
  },
  {
    code: 'da',
    shortCode: 'DA',
    englishName: 'Danish',
    nativeName: 'Dansk',
    locale: 'da-DK',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Udforsk ud over det ukendte',
    publisherName: 'ALAMIVO Mediegruppe',
    siteDescription: 'ALAMIVO — Uafhængig global og national digital journalistik. Undersøgelser, økonomi, udland, teknologi og kultur.',
    headerNoticeText: 'Digital & Trykt Udgave ALAMIVO: Udforsk ud over det ukendte.',
  },
  {
    code: 'fi',
    shortCode: 'FI',
    englishName: 'Finnish',
    nativeName: 'Suomi',
    locale: 'fi-FI',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Tutki tuntemattoman tuolle puolen',
    publisherName: 'ALAMIVO Mediakonserni',
    siteDescription: 'ALAMIVO — Riippumaton kansainvälinen ja kotimainen digijournalismi. Tutkimukset, talous, ulkomaat, teknologia ja kulttuuri.',
    headerNoticeText: 'Digitaalinen ja painettu painos ALAMIVO: Tutki tuntemattoman tuolle puolen.',
  },
  {
    code: 'no',
    shortCode: 'NO',
    englishName: 'Norwegian',
    nativeName: 'Norsk',
    locale: 'nb-NO',
    dir: 'ltr',
    brandName: 'ALAMIVO',
    tagline: 'Utforsk utover det ukjente',
    publisherName: 'ALAMIVO Mediegruppe',
    siteDescription: 'ALAMIVO — Uavhengig global og nasjonal digital journalistikk. Granskinger, økonomi, utenriks, teknologi og kultur.',
    headerNoticeText: 'Digital & Trykt Utgave ALAMIVO: Utforsk utover det ukjente.',
  },
];

export const EXTENDED_TIMEZONES: Record<string, ExtendedLanguageCode> = {
  'Asia/Ho_Chi_Minh': 'vi',
  'Asia/Saigon': 'vi',
  'Asia/Tehran': 'fa',
  'Asia/Kabul': 'fa',
  'Asia/Bangkok': 'th',
  'Europe/Warsaw': 'pl',
  'Europe/Kyiv': 'uk',
  'Europe/Kiev': 'uk',
  'Asia/Kuala_Lumpur': 'ms',
  'Asia/Brunei': 'ms',
  'Europe/Amsterdam': 'nl',
  'Europe/Bucharest': 'ro',
  'Europe/Chisinau': 'ro',
  'Europe/Athens': 'el',
  'Asia/Nicosia': 'el',
  'Europe/Stockholm': 'sv',
  'Europe/Prague': 'cs',
  'Europe/Budapest': 'hu',
  'Asia/Jerusalem': 'he',
  'Asia/Tel_Aviv': 'he',
  'Europe/Copenhagen': 'da',
  'Europe/Helsinki': 'fi',
  'Europe/Oslo': 'no',
};

type CompactUiPack = {
  translate: string;
  selectLang: string;
  epaper: string;
  newsletter: string;
  latest: string;
  breaking: string;
  photos: string;
  videos: string;
  frontPage: string;
  search: string;
  searchPh: string;
  loadMore: string;
  readMore: string;
  by: string;
  share: string;
  listen: string;
  stop: string;
  bookmark: string;
  saved: string;
  print: string;
  close: string;
  sections: string;
  subscribe: string;
  about: string;
  contact: string;
  privacy: string;
  terms: string;
  editorial: string;
  corrections: string;
  adPolicy: string;
  signIn: string;
  signOut: string;
  account: string;
  noReports: string;
  articlesFound: string;
  allPrefix: string;
  sponsored: string;
  ad: string;
  rights: string;
  related: string;
  topics: string;
  discussion: string;
  postComment: string;
  minRead: string;
  views: string;
  notFoundTitle: string;
  notFoundSub: string;
};

function makeExtUi(base: UiStrings, p: CompactUiPack): UiStrings {
  return {
    ...base,
    globalTranslate: p.translate,
    selectLanguage: p.selectLang,
    topLanguagesLabel: p.translate,
    epaper: p.epaper,
    newsletter: p.newsletter,
    latest: p.latest,
    breaking: p.breaking,
    photos: p.photos,
    videos: p.videos,
    broadsheet: p.epaper,
    frontPage: p.frontPage,
    account: p.account,
    signIn: p.signIn,
    signOut: p.signOut,
    search: p.search,
    searchPlaceholder: p.searchPh,
    latestWire: p.latest,
    allStories: p.latest,
    loadMore: p.loadMore,
    by: p.by,
    readDispatch: p.readMore,
    readFullReport: p.readMore,
    minRead: p.minRead,
    moreIn: `${p.loadMore}:`,
    breakingDispatch: p.breaking,
    views: p.views,
    share: p.share,
    listen: p.listen,
    stop: p.stop,
    bookmark: p.bookmark,
    saved: p.saved,
    print: p.print,
    topics: p.topics,
    readerDiscussion: p.discussion,
    postComment: p.postComment,
    relatedDispatches: p.related,
    allCategoryPrefix: p.allPrefix,
    noReportsFound: p.noReports,
    latestDispatchesTitle: p.latest,
    breakingDeskTitle: p.breaking,
    archiveSearchTitle: p.search,
    articlesFound: p.articlesFound,
    photoArchiveTitle: p.photos,
    close: p.close,
    videoDeskTitle: p.videos,
    sectionsTitle: p.sections,
    subscribeBtn: p.subscribe,
    allRightsReserved: p.rights,
    about: p.about,
    contact: p.contact,
    editorialPolicy: p.editorial,
    corrections: p.corrections,
    privacy: p.privacy,
    terms: p.terms,
    adPolicy: p.adPolicy,
    sponsored: p.sponsored,
    advertisement: p.ad,
  };
}

const UI_PACKS: Record<ExtendedLanguageCode, CompactUiPack> = {
  vi: {
    translate: 'Dịch', selectLang: 'Phiên bản ngôn ngữ toàn cầu', epaper: 'Báo điện tử', newsletter: 'Bản tin', latest: 'Mới nhất', breaking: 'Tin nóng', photos: 'Ảnh', videos: 'Video', frontPage: 'Trang chủ', search: 'Tìm kiếm', searchPh: 'Tìm tiêu đề, chủ đề, phóng viên...', loadMore: 'Xem thêm', readMore: 'Đọc tiếp', by: 'Theo:', share: 'Chia sẻ', listen: 'Nghe', stop: 'Dừng', bookmark: 'Lưu', saved: 'Đã lưu', print: 'In', close: 'Đóng', sections: 'Chuyên mục', subscribe: 'Đăng ký', about: 'Giới thiệu', contact: 'Liên hệ', privacy: 'Chính sách bảo mật', terms: 'Điều khoản', editorial: 'Chính sách biên tập', corrections: 'Đính chính', adPolicy: 'Chính sách quảng cáo', signIn: 'Đăng nhập', signOut: 'Đăng xuất', account: 'Tài khoản', noReports: 'Chưa có bài viết nào trong chuyên mục này.', articlesFound: 'bài viết được tìm thấy', allPrefix: 'Tất cả', sponsored: 'Tài trợ', ad: 'Quảng cáo', rights: 'Đã đăng ký bản quyền.', related: 'Bài viết liên quan', topics: 'Chủ đề:', discussion: 'Bình luận bạn đọc', postComment: 'Gửi bình luận', minRead: 'phút đọc', views: 'lượt xem', notFoundTitle: 'Không tìm thấy bài viết này', notFoundSub: 'Bài viết hoặc chuyên mục có thể đã chuyển hoặc không có trong phiên bản ngôn ngữ này.',
  },
  fa: {
    translate: 'ترجمه', selectLang: 'نسخه زبان‌های جهانی', epaper: 'روزنامه الکترونیک', newsletter: 'خبرنامه', latest: 'تازه‌ترین', breaking: 'خبر فوری', photos: 'عکس', videos: 'ویدیو', frontPage: 'صفحه نخست', search: 'جستجو', searchPh: 'جستجوی تیتر، موضوع یا خبرنگار...', loadMore: 'مشاهده بیشتر', readMore: 'ادامه مطلب', by: 'نویسنده:', share: 'اشتراک‌گذاری', listen: 'شنیدن', stop: 'توقف', bookmark: 'ذخیره', saved: 'ذخیره‌شده', print: 'چاپ', close: 'بستن', sections: 'بخش‌ها', subscribe: 'عضویت', about: 'درباره ما', contact: 'تماس با ما', privacy: 'حریم خصوصی', terms: 'قوانین', editorial: 'سیاست تحریریه', corrections: 'اصلاحیه', adPolicy: 'سیاست تبلیغات', signIn: 'ورود', signOut: 'خروج', account: 'حساب کاربری', noReports: 'هنوز گزارشی در این بخش منتشر نشده است.', articlesFound: 'گزارش یافت شد', allPrefix: 'همه', sponsored: 'حمایت‌شده', ad: 'تبلیغ', rights: 'تمامی حقوق محفوظ است.', related: 'گزارش‌های مرتبط', topics: 'موضوعات:', discussion: 'دیدگاه خوانندگان', postComment: 'ارسال دیدگاه', minRead: 'دقیقه مطالعه', views: 'بازدید', notFoundTitle: 'این گزارش یافت نشد', notFoundSub: 'این مقاله یا بخش ممکن است جابه‌جا شده یا در این نسخه زبانی در دسترس نباشد.',
  },
  th: {
    translate: 'แปลภาษา', selectLang: 'ฉบับภาษานานาชาติ', epaper: 'อีเปเปอร์', newsletter: 'จดหมายข่าว', latest: 'ล่าสุด', breaking: 'ข่าวด่วน', photos: 'ภาพข่าว', videos: 'วิดีโอ', frontPage: 'หน้าแรก', search: 'ค้นหา', searchPh: 'ค้นหาพาดหัว หัวข้อ ผู้สื่อข่าว...', loadMore: 'ดูเพิ่มเติม', readMore: 'อ่านต่อ', by: 'โดย:', share: 'แชร์', listen: 'ฟัง', stop: 'หยุด', bookmark: 'บันทึก', saved: 'บันทึกแล้ว', print: 'พิมพ์', close: 'ปิด', sections: 'หมวดหมู่', subscribe: 'สมัครรับข่าว', about: 'เกี่ยวกับเรา', contact: 'ติดต่อเรา', privacy: 'นโยบายความเป็นส่วนตัว', terms: 'ข้อกำหนด', editorial: 'นโยบายบรรณาธิการ', corrections: 'การแก้ไขข่าว', adPolicy: 'นโยบายโฆษณา', signIn: 'เข้าสู่ระบบ', signOut: 'ออกจากระบบ', account: 'บัญชี', noReports: 'ยังไม่มีรายงานในหมวดหมู่นี้', articlesFound: 'บทความที่พบ', allPrefix: 'ทั้งหมด', sponsored: 'ผู้สนับสนุน', ad: 'โฆษณา', rights: 'สงวนลิขสิทธิ์', related: 'ข่าวที่เกี่ยวข้อง', topics: 'หัวข้อ:', discussion: 'ความคิดเห็นผู้อ่าน', postComment: 'ส่งความคิดเห็น', minRead: 'นาทีอ่าน', views: 'ครั้ง', notFoundTitle: 'ไม่พบรายงานข่าวนี้', notFoundSub: 'บทความหรือหมวดหมู่อาจถูกย้ายหรือไม่มีในฉบับภาษานี้',
  },
  pl: {
    translate: 'Tłumacz', selectLang: 'Globalna edycja językowa', epaper: 'E-wydanie', newsletter: 'Newsletter', latest: 'Najnowsze', breaking: 'Pilne', photos: 'Zdjęcia', videos: 'Wideo', frontPage: 'Strona główna', search: 'Szukaj', searchPh: 'Szukaj tytułów, tematów, autorów...', loadMore: 'Pokaż więcej', readMore: 'Czytaj dalej', by: 'Autor:', share: 'Udostępnij', listen: 'Słuchaj', stop: 'Zatrzymaj', bookmark: 'Zapisz', saved: 'Zapisano', print: 'Drukuj', close: 'Zamknij', sections: 'Działy', subscribe: 'Subskrybuj', about: 'O nas', contact: 'Kontakt', privacy: 'Polityka prywatności', terms: 'Regulamin', editorial: 'Polityka redakcyjna', corrections: 'Sprostowania', adPolicy: 'Polityka reklamowa', signIn: 'Zaloguj się', signOut: 'Wyloguj się', account: 'Konto', noReports: 'Brak opublikowanych artykułów w tej sekcji.', articlesFound: 'znalezionych artykułów', allPrefix: 'Wszystkie', sponsored: 'Sponsorowane', ad: 'Reklama', rights: 'Wszelkie prawa zastrzeżone.', related: 'Powiązane artykuły', topics: 'Tematy:', discussion: 'Dyskusja czytelników', postComment: 'Dodaj komentarz', minRead: 'min czytania', views: 'wyświetleń', notFoundTitle: 'Nie znaleziono artykułu', notFoundSub: 'Artykuł mógł zostać przeniesiony lub jest niedostępny w tej edycji językowej.',
  },
  uk: {
    translate: 'Перекласти', selectLang: 'Глобальне мовне видання', epaper: 'Е-газета', newsletter: 'Розсилка', latest: 'Останні', breaking: 'Терміново', photos: 'Фото', videos: 'Відео', frontPage: 'Головна', search: 'Пошук', searchPh: 'Шукати заголовки, теми, авторів...', loadMore: 'Показати ще', readMore: 'Читати далі', by: 'Автор:', share: 'Поділитися', listen: 'Слухати', stop: 'Зупинити', bookmark: 'Зберегти', saved: 'Збережено', print: 'Друк', close: 'Закрити', sections: 'Розділи', subscribe: 'Підписатися', about: 'Про нас', contact: 'Контакти', privacy: 'Політика конфіденційності', terms: 'Умови', editorial: 'Редакційна політика', corrections: 'Виправлення', adPolicy: 'Рекламна політика', signIn: 'Увійти', signOut: 'Вийти', account: 'Акаунт', noReports: 'У цьому розділі ще немає опублікованих матеріалів.', articlesFound: 'знайдено статей', allPrefix: 'Усі', sponsored: 'Партнерське', ad: 'Реклама', rights: 'Усі права захищено.', related: 'Схожі матеріали', topics: 'Теми:', discussion: 'Обговорення читачів', postComment: 'Надіслати коментар', minRead: 'хв читання', views: 'переглядів', notFoundTitle: 'Цей матеріал не знайдено', notFoundSub: 'Стаття могла бути переміщена або недоступна в цій мовній версії.',
  },
  ms: {
    translate: 'Terjemah', selectLang: 'Edisi Bahasa Global', epaper: 'E-Kertas', newsletter: 'Buletin', latest: 'Terkini', breaking: 'Berita Terkini', photos: 'Foto', videos: 'Video', frontPage: 'Laman Utama', search: 'Cari', searchPh: 'Cari tajuk, topik, wartawan...', loadMore: 'Muat Lagi', readMore: 'Baca Lanjut', by: 'Oleh:', share: 'Kongsi', listen: 'Dengar', stop: 'Henti', bookmark: 'Simpan', saved: 'Disimpan', print: 'Cetak', close: 'Tutup', sections: 'Seksyen', subscribe: 'Langgan', about: 'Tentang Kami', contact: 'Hubungi', privacy: 'Dasar Privasi', terms: 'Terma', editorial: 'Dasar Editorial', corrections: 'Pembetulan', adPolicy: 'Dasar Iklan', signIn: 'Log Masuk', signOut: 'Log Keluar', account: 'Akaun', noReports: 'Tiada laporan diterbitkan dalam bahagian ini lagi.', articlesFound: 'artikel ditemui', allPrefix: 'Semua', sponsored: 'Ditaja', ad: 'Iklan', rights: 'Hak cipta terpelihara.', related: 'Laporan Berkaitan', topics: 'Topik:', discussion: 'Perbincangan Pembaca', postComment: 'Hantar Komen', minRead: 'min bacaan', views: 'tontonan', notFoundTitle: 'Laporan ini tidak ditemui', notFoundSub: 'Artikel atau seksyen mungkin telah dipindahkan atau tidak tersedia dalam edisi bahasa ini.',
  },
  nl: {
    translate: 'Vertaal', selectLang: 'Wereldwijde taaleditie', epaper: 'E-paper', newsletter: 'Nieuwsbrief', latest: 'Laatste', breaking: 'Laatste nieuws', photos: 'Foto’s', videos: 'Video’s', frontPage: 'Voorpagina', search: 'Zoeken', searchPh: 'Zoek koppen, onderwerpen, auteurs...', loadMore: 'Meer laden', readMore: 'Lees verder', by: 'Door:', share: 'Delen', listen: 'Luister', stop: 'Stop', bookmark: 'Bewaar', saved: 'Bewaard', print: 'Afdrukken', close: 'Sluiten', sections: 'Rubrieken', subscribe: 'Abonneren', about: 'Over ons', contact: 'Contact', privacy: 'Privacybeleid', terms: 'Voorwaarden', editorial: 'Redactiebeleid', corrections: 'Correcties', adPolicy: 'Advertentiebeleid', signIn: 'Inloggen', signOut: 'Uitloggen', account: 'Account', noReports: 'Nog geen gepubliceerde artikelen in deze rubriek.', articlesFound: 'artikelen gevonden', allPrefix: 'Alle', sponsored: 'Gesponsord', ad: 'Advertentie', rights: 'Alle rechten voorbehouden.', related: 'Gerelateerd nieuws', topics: 'Onderwerpen:', discussion: 'Lezersreacties', postComment: 'Plaats reactie', minRead: 'min leestijd', views: 'weergaven', notFoundTitle: 'Dit bericht is niet gevonden', notFoundSub: 'Het artikel is mogelijk verplaatst of niet beschikbaar in deze taaleditie.',
  },
  ro: {
    translate: 'Traduceți', selectLang: 'Ediția globală de limbă', epaper: 'E-ziar', newsletter: 'Newsletter', latest: 'Ultimele', breaking: 'Știri de ultimă oră', photos: 'Foto', videos: 'Video', frontPage: 'Prima pagină', search: 'Căutare', searchPh: 'Caută titluri, subiecte, reporteri...', loadMore: 'Încarcă mai mult', readMore: 'Citește mai mult', by: 'De:', share: 'Distribuie', listen: 'Ascultă', stop: 'Oprește', bookmark: 'Salvează', saved: 'Salvat', print: 'Tipărește', close: 'Închide', sections: 'Secțiuni', subscribe: 'Abonează-te', about: 'Despre noi', contact: 'Contact', privacy: 'Confidențialitate', terms: 'Termeni', editorial: 'Politică editorială', corrections: 'Corecții', adPolicy: 'Politică publicitară', signIn: 'Autentificare', signOut: 'Deconectare', account: 'Cont', noReports: 'Nu există încă articole publicate în această secțiune.', articlesFound: 'articole găsite', allPrefix: 'Toate', sponsored: 'Sponsorizat', ad: 'Publicitate', rights: 'Toate drepturile rezervate.', related: 'Știri similare', topics: 'Subiecte:', discussion: 'Comentariile cititorilor', postComment: 'Postează comentariul', minRead: 'min lectură', views: 'vizualizări', notFoundTitle: 'Articolul nu a fost găsit', notFoundSub: 'Articolul a fost mutat sau nu este disponibil în această ediție lingvistică.',
  },
  el: {
    translate: 'Μετάφραση', selectLang: 'Παγκόσμια γλωσσική έκδοση', epaper: 'Ηλεκτρονική έκδοση', newsletter: 'Ενημερωτικό δελτίο', latest: 'Τελευταία', breaking: 'Έκτακτη είδηση', photos: 'Φωτογραφίες', videos: 'Βίντεο', frontPage: 'Αρχική', search: 'Αναζήτηση', searchPh: 'Αναζήτηση τίτλων, θεμάτων, συντακτών...', loadMore: 'Φόρτωση περισσότερων', readMore: 'Διαβάστε більше', by: 'Από:', share: 'Κοινοποίηση', listen: 'Ακρόαση', stop: 'Διακοπή', bookmark: 'Αποθήκευση', saved: 'Αποθηκευμένο', print: 'Εκτύπωση', close: 'Κλείσιμο', sections: 'Ενότητες', subscribe: 'Εγγραφή', about: 'Σχετικά', contact: 'Επικοινωνία', privacy: 'Απόρρητο', terms: 'Όροι', editorial: 'Συντακτική πολιτική', corrections: 'Διορθώσεις', adPolicy: 'Πολιτική διαφημίσεων', signIn: 'Σύνδεση', signOut: 'Αποσύνδεση', account: 'Λογαριασμός', noReports: 'Δεν υπάρχουν ακόμη δημοσιευμένα άρθρα σε αυτήν την ενότητα.', articlesFound: 'άρθρα βρέθηκαν', allPrefix: 'Όλα', sponsored: 'Χορηγούμενο', ad: 'Διαφήμιση', rights: 'Με επιφύλαξη παντός δικαιώματος.', related: 'Σχετικές ειδήσεις', topics: 'Θέματα:', discussion: 'Σχόλια αναγνωστών', postComment: 'Δημοσίευση σχολίου', minRead: 'λεπτά ανάγνωσης', views: 'προβολές', notFoundTitle: 'Το άρθρο δεν βρέθηκε', notFoundSub: 'Το άρθρο ενδέχεται να μετακινήθηκε ή να μην είναι διαθέσιμο σε αυτήν τη γλώσσα.',
  },
  sv: {
    translate: 'Översätt', selectLang: 'Global språkutgåva', epaper: 'E-tidning', newsletter: 'Nyhetsbrev', latest: 'Senaste', breaking: 'Just nu', photos: 'Bilder', videos: 'Video', frontPage: 'Startsida', search: 'Sök', searchPh: 'Sök rubriker, ämnen, reportrar...', loadMore: 'Ladda fler', readMore: 'Läs mer', by: 'Av:', share: 'Dela', listen: 'Lyssna', stop: 'Stoppa', bookmark: 'Spara', saved: 'Sparad', print: 'Skriv ut', close: 'Stäng', sections: 'Avdelningar', subscribe: 'Prenumerera', about: 'Om oss', contact: 'Kontakt', privacy: 'Integritetspolicy', terms: 'Villkor', editorial: 'Redaktionell policy', corrections: 'Rättelser', adPolicy: 'Annonspolicy', signIn: 'Logga in', signOut: 'Logga ut', account: 'Konto', noReports: 'Inga publicerade artiklar i denna avdelning ännu.', articlesFound: 'artiklar hittades', allPrefix: 'Alla', sponsored: 'Sponsrat', ad: 'Annons', rights: 'Alla rättigheter förbehållna.', related: 'Relaterade artiklar', topics: 'Ämnen:', discussion: 'Läsarkommentarer', postComment: 'Publicera kommentar', minRead: 'min läsning', views: 'visningar', notFoundTitle: 'Artikeln kunde inte hittas', notFoundSub: 'Artikeln kan ha flyttats eller saknas i den valda språkutgåvan.',
  },
  cs: {
    translate: 'Přeložit', selectLang: 'Globální jazykové vydání', epaper: 'E-noviny', newsletter: 'Newsletter', latest: 'Nejnovější', breaking: 'Mimořádné', photos: 'Foto', videos: 'Video', frontPage: 'Titulní strana', search: 'Hledat', searchPh: 'Hledat titulky, témata, autory...', loadMore: 'Načíst další', readMore: 'Číst více', by: 'Autor:', share: 'Sdílet', listen: 'Poslouchat', stop: 'Zastavit', bookmark: 'Uložit', saved: 'Uloženo', print: 'Tisk', close: 'Zavřít', sections: 'Rubriky', subscribe: 'Odebírat', about: 'O nás', contact: 'Kontakt', privacy: 'Ochrana soukromí', terms: 'Podmínky', editorial: 'Redakční zásady', corrections: 'Opravy', adPolicy: 'Zásady reklamy', signIn: 'Přihlásit se', signOut: 'Odhlásit se', account: 'Účet', noReports: 'V této rubrice zatím nejsou žádné publikované články.', articlesFound: 'nalezených článků', allPrefix: 'Vše', sponsored: 'Sponzorováno', ad: 'Reklama', rights: 'Všechna práva vyhrazena.', related: 'Související zprávy', topics: 'Témata:', discussion: 'Diskuse čtenářů', postComment: 'Odeslat komentář', minRead: 'min čtení', views: 'zobrazení', notFoundTitle: 'Článek nebyl nalezen', notFoundSub: 'Článek mohl být přesunut nebo není dostupný v této jazykové verzi.',
  },
  hu: {
    translate: 'Fordítás', selectLang: 'Globális nyelvi kiadás', epaper: 'E-újság', newsletter: 'Hírlevél', latest: 'Legfrissebb', breaking: 'Rendkívüli', photos: 'Fotók', videos: 'Videók', frontPage: 'Címlap', search: 'Keresés', searchPh: 'Keresés cím, téma vagy szerző alapján...', loadMore: 'Több betöltése', readMore: 'Tovább olvasom', by: 'Szerző:', share: 'Megosztás', listen: 'Hallgatás', stop: 'Leállítás', bookmark: 'Mentés', saved: 'Mentve', print: 'Nyomtatás', close: 'Bezárás', sections: 'Rovatok', subscribe: 'Feliratkozás', about: 'Rólunk', contact: 'Kapcsolat', privacy: 'Adatvédelem', terms: 'Feltételek', editorial: 'Szerkesztési elvek', corrections: 'Helyreigazítás', adPolicy: 'Hirdetési szabályzat', signIn: 'Bejelentkezés', signOut: 'Kijelentkezés', account: 'Fiók', noReports: 'Ebben a rovatban még nincs közzétett cikk.', articlesFound: 'találat', allPrefix: 'Összes', sponsored: 'Szponzorált', ad: 'Hirdetés', rights: 'Minden jog fenntartva.', related: 'Kapcsolódó hírek', topics: 'Témák:', discussion: 'Olvasói hozzászólások', postComment: 'Hozzászólás küldése', minRead: 'perc olvasás', views: 'megtekintés', notFoundTitle: 'A cikk nem található', notFoundSub: 'A cikk áthelyezésre került vagy nem érhető el ezen a nyelven.',
  },
  he: {
    translate: 'תרגם', selectLang: 'מהדורת שפות גלובלית', epaper: 'מהדורה דיגיטלית', newsletter: 'ניוזלטר', latest: 'עדכני', breaking: 'מבזק', photos: 'תמונות', videos: 'וידאו', frontPage: 'עמוד ראשי', search: 'חיפוש', searchPh: 'חיפוש כותרות, נושאים או כתבים...', loadMore: 'טען עוד', readMore: 'קרא עוד', by: 'מאת:', share: 'שיתוף', listen: 'האזן', stop: 'עצור', bookmark: 'שמור', saved: 'נשמר', print: 'הדפס', close: 'סגור', sections: 'מדורים', subscribe: 'הרשמה', about: 'אודות', contact: 'צור קשר', privacy: 'פרטיות', terms: 'תנאים', editorial: 'מדיניות עריכה', corrections: 'תיקונים', adPolicy: 'מדיניות פרסום', signIn: 'התחבר', signOut: 'התנתק', account: 'חשבון', noReports: 'אין עדיין כתבות מפורסמות במדור זה.', articlesFound: 'כתבות נמצאו', allPrefix: 'הכול', sponsored: 'ממומן', ad: 'פרסומת', rights: 'כל הזכויות שמורות.', related: 'כתבות קשורות', topics: 'נושאים:', discussion: 'תגובות קוראים', postComment: 'פרסם תגובה', minRead: 'דקות קריאה', views: 'צפיות', notFoundTitle: 'הכתבה לא נמצאה', notFoundSub: 'ייתכן שהכתבה הועברה או שאינה זמינה במהדורת שפה זו.',
  },
  da: {
    translate: 'Oversæt', selectLang: 'Global sprogudgave', epaper: 'E-avis', newsletter: 'Nyhedsbrev', latest: 'Seneste', breaking: 'Seneste nyt', photos: 'Fotos', videos: 'Video', frontPage: 'Forside', search: 'Søg', searchPh: 'Søg overskrifter, emner, journalister...', loadMore: 'Indlæs flere', readMore: 'Læs mere', by: 'Af:', share: 'Del', listen: 'Lyt', stop: 'Stop', bookmark: 'Gem', saved: 'Gemt', print: 'Udskriv', close: 'Luk', sections: 'Sektioner', subscribe: 'Tilmeld', about: 'Om os', contact: 'Kontakt', privacy: 'Privatlivspolitik', terms: 'Vilkår', editorial: 'Redaktionel politik', corrections: 'Rettelser', adPolicy: 'Annoncepolitik', signIn: 'Log ind', signOut: 'Log ud', account: 'Konto', noReports: 'Ingen publicerede artikler i denne sektion endnu.', articlesFound: 'artikler fundet', allPrefix: 'Alle', sponsored: 'Sponsoreret', ad: 'Annonce', rights: 'Alle rettigheder forbeholdes.', related: 'Relaterede artikler', topics: 'Emner:', discussion: 'Læserkommentarer', postComment: 'Send kommentar', minRead: 'min læsning', views: 'visninger', notFoundTitle: 'Artiklen blev ikke fundet', notFoundSub: 'Artiklen kan være flyttet eller er ikke tilgængelig i denne sprogudgave.',
  },
  fi: {
    translate: 'Käännä', selectLang: 'Globaali kieliversio', epaper: 'E-lehti', newsletter: 'Uutiskirje', latest: 'Uusimmat', breaking: 'Tuoreimmat', photos: 'Kuvat', videos: 'Videot', frontPage: 'Etusivu', search: 'Haku', searchPh: 'Hae otsikoita, aiheita, toimittajia...', loadMore: 'Lataa lisää', readMore: 'Lue lisää', by: 'Kirjoittaja:', share: 'Jaa', listen: 'Kuuntele', stop: 'Pysäytä', bookmark: 'Tallenna', saved: 'Tallennettu', print: 'Tulosta', close: 'Sulje', sections: 'Osastot', subscribe: 'Tilaa', about: 'Tietoa meistä', contact: 'Yhteystiedot', privacy: 'Tietosuoja', terms: 'Ehdot', editorial: 'Toimituksellinen linja', corrections: 'Oikaisut', adPolicy: 'Mainoskäytäntö', signIn: 'Kirjaudu', signOut: 'Kirjaudu ulos', account: 'Tili', noReports: 'Tässä osiossa ei ole vielä julkaistuja artikkeleita.', articlesFound: 'artikkelia löytyi', allPrefix: 'Kaikki', sponsored: 'Sponsoroitu', ad: 'Mainos', rights: 'Kaikki oikeudet pidätetään.', related: 'Aiheeseen liittyvää', topics: 'Aiheet:', discussion: 'Lukijoiden kommentit', postComment: 'Lähetä kommentti', minRead: 'min luku', views: 'katselua', notFoundTitle: 'Artikkelia ei löytynyt', notFoundSub: 'Artikkeli on saatettu siirtää tai se ei ole saatavilla tässä kieliversiossa.',
  },
  no: {
    translate: 'Oversett', selectLang: 'Global språkutgave', epaper: 'E-avis', newsletter: 'Nyhetsbrev', latest: 'Siste', breaking: 'Siste nytt', photos: 'Bilder', videos: 'Video', frontPage: 'Forside', search: 'Søk', searchPh: 'Søk titler, emner, journalister...', loadMore: 'Last flere', readMore: 'Les mer', by: 'Av:', share: 'Del', listen: 'Lytt', stop: 'Stopp', bookmark: 'Lagre', saved: 'Lagret', print: 'Skriv ut', close: 'Lukk', sections: 'Seksjoner', subscribe: 'Abonner', about: 'Om oss', contact: 'Kontakt', privacy: 'Personvern', terms: 'Vilkår', editorial: 'Redaksjonell linje', corrections: 'Rettelser', adPolicy: 'Annonsepolicy', signIn: 'Logg inn', signOut: 'Logg ut', account: 'Konto', noReports: 'Ingen publiserte artikler i denne seksjonen ennå.', articlesFound: 'artikler funnet', allPrefix: 'Alle', sponsored: 'Sponset', ad: 'Annonse', rights: 'Alle rettigheter forbeholdt.', related: 'Relaterte saker', topics: 'Emner:', discussion: 'Leserkommentarer', postComment: 'Publiser kommentar', minRead: 'min lesing', views: 'visninger', notFoundTitle: 'Artikkelen ble ikke funnet', notFoundSub: 'Artikkelen kan være flyttet eller er ikke tilgjengelig i denne språkutgaven.',
  },
};

// Fix minor Greek typo inside UI_PACKS.el.readMore
UI_PACKS.el.readMore = 'Διαβάστε περισσότερα';

export function buildExtendedUiTranslations(enBase: UiStrings): Record<ExtendedLanguageCode, UiStrings> {
  const out = {} as Record<ExtendedLanguageCode, UiStrings>;
  (Object.keys(UI_PACKS) as ExtendedLanguageCode[]).forEach((code) => {
    out[code] = makeExtUi(enBase, UI_PACKS[code]);
  });
  return out;
}

export const EXTENDED_NOT_FOUND: Record<
  ExtendedLanguageCode,
  { badge: string; title: string; subtitle: string }
> = (Object.keys(UI_PACKS) as ExtendedLanguageCode[]).reduce((acc, code) => {
  acc[code] = {
    badge: 'HTTP 404',
    title: UI_PACKS[code].notFoundTitle,
    subtitle: UI_PACKS[code].notFoundSub,
  };
  return acc;
}, {} as Record<ExtendedLanguageCode, { badge: string; title: string; subtitle: string }>);

export function buildExtendedFeatureLabels(enBase: ExtraFeatureLabels): Record<ExtendedLanguageCode, ExtraFeatureLabels> {
  const out = {} as Record<ExtendedLanguageCode, ExtraFeatureLabels>;
  (Object.keys(UI_PACKS) as ExtendedLanguageCode[]).forEach((code) => {
    out[code] = { ...enBase };
  });
  return out;
}

export const EXTENDED_SOCIAL_NETWORK_NAMES: Record<ExtendedLanguageCode, Record<string, string>> = {
  vi: {}, fa: {}, th: {}, pl: {}, uk: {}, ms: {}, nl: {}, ro: {},
  el: {}, sv: {}, cs: {}, hu: {}, he: {}, da: {}, fi: {}, no: {},
};

type CatNameMap = [
  bd: string, pol: string, nat: string, intl: string, eco: string, biz: string,
  tech: string, sport: string, ent: string, edu: string, life: string, health: string,
  crime: string, op: string, rel: string, jobs: string, spec: string
];

const CAT_NAMES: Record<ExtendedLanguageCode, CatNameMap> = {
  vi: ['Bangladesh', 'Chính trị', 'Quốc gia', 'Quốc tế', 'Kinh tế', 'Kinh doanh', 'Công nghệ', 'Thể thao', 'Giải trí', 'Giáo dục', 'Đời sống', 'Sức khỏe', 'Pháp luật', 'Ý kiến', 'Tôn giáo', 'Việc làm', 'Đặc biệt'],
  fa: ['بنگلادش', 'سیاست', 'ملی', 'بین‌الملل', 'اقتصاد', 'تجارت', 'فناوری', 'ورزش', 'سرگرمی', 'آموزش', 'سبک زندگی', 'سلامت', 'حقوق و جرایم', 'دیدگاه', 'دین و فرهنگ', 'مشاغل', 'گزارش ویژه'],
  th: ['บังกลาเทศ', 'การเมือง', 'ในประเทศ', 'ต่างประเทศ', 'เศรษฐกิจ', 'ธุรกิจ', 'เทคโนโลยี', 'กีฬา', 'บันเทิง', 'การศึกษา', 'ไลฟ์สไตล์', 'สุขภาพ', 'อาชญากรรม', 'ความคิดเห็น', 'ศาสนา', 'งาน', 'รายงานพิเศษ'],
  pl: ['Bangladesz', 'Polityka', 'Kraj', 'Świat', 'Gospodarka', 'Biznes', 'Technologia', 'Sport', 'Rozrywka', 'Edukacja', 'Styl życia', 'Zdrowie', 'Prawo i kryminalne', 'Opinie', 'Religia', 'Praca', 'Raport specjalny'],
  uk: ['Бангладеш', 'Політика', 'Національні', 'Світ', 'Економіка', 'Бізнес', 'Технології', 'Спорт', 'Розваги', 'Освіта', 'Стиль життя', 'Здоров’я', 'Кримінал і право', 'Думки', 'Релігія', 'Робота', 'Спецрепортаж'],
  ms: ['Bangladesh', 'Politik', 'Nasional', 'Antarabangsa', 'Ekonomi', 'Perniagaan', 'Teknologi', 'Sukan', 'Hiburan', 'Pendidikan', 'Gaya Hidup', 'Kesihatan', 'Jenayah & Undang-undang', 'Pendapat', 'Agama', 'Kerjaya', 'Laporan Khas'],
  nl: ['Bangladesh', 'Politiek', 'Nationaal', 'Internationaal', 'Economie', 'Zakelijk', 'Technologie', 'Sport', 'Entertainment', 'Onderwijs', 'Lifestyle', 'Gezondheid', 'Misdaad & Recht', 'Opinie', 'Religie', 'Banen', 'Speciaal'],
  ro: ['Bangladesh', 'Politică', 'Național', 'Internațional', 'Economie', 'Afaceri', 'Tehnologie', 'Sport', 'Divertisment', 'Educație', 'Stil de viață', 'Sănătate', 'Justiție', 'Opinii', 'Religie', 'Cariere', 'Special'],
  el: ['Μπαγκλαντές', 'Πολιτική', 'Ελλάδα & Εθνικά', 'Κόσμος', 'Οικονομία', 'Επιχειρήσεις', 'Τεχνολογία', 'Αθλητισμός', 'Ψυχαγωγία', 'Εκπαίδευση', 'Lifestyle', 'Υγεία', 'Δικαιοσύνη', 'Απόψεις', 'Θρησκεία', 'Εργασία', 'Ειδικά Θέματα'],
  sv: ['Bangladesh', 'Politik', 'Inrikes', 'Utrikes', 'Ekonomi', 'Näringsliv', 'Teknik', 'Sport', 'Nöje', 'Utbildning', 'Livsstil', 'Hälsa', 'Brott & Juridik', 'Opinion', 'Religion', 'Jobb', 'Special'],
  cs: ['Bangladéš', 'Politika', 'Domov', 'Svět', 'Ekonomika', 'Byznys', 'Technologie', 'Sport', 'Zábava', 'Vzdělávání', 'Životní styl', 'Zdraví', 'Krimi a právo', 'Názory', 'Náboženství', 'Práce', 'Speciál'],
  hu: ['Banglades', 'Politika', 'Belföld', 'Külföld', 'Gazdaság', 'Üzlet', 'Technológia', 'Sport', 'Szórakozás', 'Oktatás', 'Életmód', 'Egészség', 'Bűnügy és jog', 'Vélemény', 'Vallás', 'Karrier', 'Különkiadás'],
  he: ['בנגלדש', 'פוליטיקה', 'ארצי', 'עולם', 'כלכלה', 'עסקים', 'טכנולוגיה', 'ספורט', 'בידור', 'חינוך', 'סגנון חיים', 'בריאות', 'משפט ופלילים', 'דעות', 'דת', 'דרושים', 'מיוחד'],
  da: ['Bangladesh', 'Politik', 'Indland', 'Udland', 'Økonomi', 'Erhverv', 'Teknologi', 'Sport', 'Underholdning', 'Uddannelse', 'Livsstil', 'Sundhed', 'Krimi & Jura', 'Debat', 'Religion', 'Job', 'Special'],
  fi: ['Bangladesh', 'Politiikka', 'Kotimaa', 'Ulkomaat', 'Talous', 'Liiketoiminta', 'Teknologia', 'Urheilu', 'Viihde', 'Koulutus', 'Lifestyle', 'Terveys', 'Rikos ja laki', 'Mielipide', 'Uskonto', 'Työ', 'Erikoisraportti'],
  no: ['Bangladesh', 'Politikk', 'Innenriks', 'Utenriks', 'Økonomi', 'Næringsliv', 'Teknologi', 'Sport', 'Underholdning', 'Utdanning', 'Livsstil', 'Helse', 'Krim og jus', 'Meninger', 'Religion', 'Jobb', 'Spesial'],
};

const CAT_IDS = [
  'bangladesh', 'politics', 'national', 'international', 'economy', 'business',
  'technology', 'sports', 'entertainment', 'education', 'lifestyle', 'health',
  'crime', 'opinion', 'religion', 'jobs', 'special',
] as const;

export const EXTENDED_CATEGORY_TRANSLATIONS: Record<
  ExtendedLanguageCode,
  Record<string, CategoryTranslation>
> = (Object.keys(CAT_NAMES) as ExtendedLanguageCode[]).reduce((acc, code) => {
  const row = CAT_NAMES[code];
  const map: Record<string, CategoryTranslation> = {};
  CAT_IDS.forEach((id, idx) => {
    map[id] = { name: row[idx], description: row[idx], subs: {} };
  });
  acc[code] = map;
  return acc;
}, {} as Record<ExtendedLanguageCode, Record<string, CategoryTranslation>>);

export const EXTENDED_SECTION_TRANSLATIONS: Record<ExtendedLanguageCode, Record<string, string>> = (
  Object.keys(CAT_NAMES) as ExtendedLanguageCode[]
).reduce((acc, code) => {
  const r = CAT_NAMES[code];
  const p = UI_PACKS[code];
  acc[code] = {
    'sec-1': `${p.latest}`,
    'sec-2': `${r[0]} & ${r[2]}`,
    'sec-3': r[1],
    'sec-4': r[4],
    'sec-5': r[3],
    'sec-6': r[7],
    'sec-7': r[5],
    'sec-8': p.photos,
    'sec-9': p.videos,
    'sec-10': r[6],
    'sec-11': r[13],
    'sec-12': r[8],
    'sec-13': r[9],
    'sec-14': r[10],
    'sec-15': r[11],
    'sec-16': r[12],
    'sec-17': r[2],
    'sec-18': r[15],
    'sec-19': r[14],
    'sec-20': r[16],
  };
  return acc;
}, {} as Record<ExtendedLanguageCode, Record<string, string>>);

export const EXTENDED_LANG_NAMES: Record<ExtendedLanguageCode, string> = {
  vi: 'Vietnamese',
  fa: 'Persian',
  th: 'Thai',
  pl: 'Polish',
  uk: 'Ukrainian',
  ms: 'Malay',
  nl: 'Dutch',
  ro: 'Romanian',
  el: 'Greek',
  sv: 'Swedish',
  cs: 'Czech',
  hu: 'Hungarian',
  he: 'Hebrew',
  da: 'Danish',
  fi: 'Finnish',
  no: 'Norwegian',
};

export const EXTENDED_CORE_DICTIONARY: Record<
  string,
  Partial<Record<ExtendedLanguageCode, string>>
> = {
  'Breaking News': {
    vi: 'Tin nóng', fa: 'خبر فوری', th: 'ข่าวด่วน', pl: 'Pilne wiadomości', uk: 'Термінові новини', ms: 'Berita Terkini', nl: 'Laatste nieuws', ro: 'Știri de ultimă oră', el: 'Έκτακτη είδηση', sv: 'Just nu', cs: 'Mimořádné zprávy', hu: 'Rendkívüli hírek', he: 'מבזק חדשות', da: 'Seneste nyt', fi: 'Tuoreimmat uutiset', no: 'Siste nytt',
  },
  'International': {
    vi: 'Quốc tế', fa: 'بین‌الملل', th: 'ต่างประเทศ', pl: 'Świat', uk: 'Світ', ms: 'Antarabangsa', nl: 'Internationaal', ro: 'Internațional', el: 'Διεθνή', sv: 'Utrikes', cs: 'Svět', hu: 'Külföld', he: 'עולם', da: 'Udland', fi: 'Ulkomaat', no: 'Utenriks',
  },
  'National': {
    vi: 'Quốc gia', fa: 'ملی', th: 'ในประเทศ', pl: 'Kraj', uk: 'Національні', ms: 'Nasional', nl: 'Nationaal', ro: 'Național', el: 'Εθνικά', sv: 'Inrikes', cs: 'Domov', hu: 'Belföld', he: 'ארצי', da: 'Indland', fi: 'Kotimaa', no: 'Innenriks',
  },
  'Politics': {
    vi: 'Chính trị', fa: 'سیاست', th: 'การเมือง', pl: 'Polityka', uk: 'Політика', ms: 'Politik', nl: 'Politiek', ro: 'Politică', el: 'Πολιτική', sv: 'Politik', cs: 'Politika', hu: 'Politika', he: 'פוליטיקה', da: 'Politik', fi: 'Politiikka', no: 'Politikk',
  },
  'Economy': {
    vi: 'Kinh tế', fa: 'اقتصاد', th: 'เศรษฐกิจ', pl: 'Gospodarka', uk: 'Економіка', ms: 'Ekonomi', nl: 'Economie', ro: 'Economie', el: 'Οικονομία', sv: 'Ekonomi', cs: 'Ekonomika', hu: 'Gazdaság', he: 'כלכלה', da: 'Økonomi', fi: 'Talous', no: 'Økonomi',
  },
  'Business': {
    vi: 'Kinh doanh', fa: 'تجارت', th: 'ธุรกิจ', pl: 'Biznes', uk: 'Бізнес', ms: 'Perniagaan', nl: 'Zakelijk', ro: 'Afaceri', el: 'Επιχειρήσεις', sv: 'Näringsliv', cs: 'Byznys', hu: 'Üzlet', he: 'עסקים', da: 'Erhverv', fi: 'Liiketoiminta', no: 'Næringsliv',
  },
  'Technology': {
    vi: 'Công nghệ', fa: 'فناوری', th: 'เทคโนโลยี', pl: 'Technologia', uk: 'Технології', ms: 'Teknologi', nl: 'Technologie', ro: 'Tehnologie', el: 'Τεχνολογία', sv: 'Teknik', cs: 'Technologie', hu: 'Technológia', he: 'טכנולוגיה', da: 'Teknologi', fi: 'Teknologia', no: 'Teknologi',
  },
  'Sports': {
    vi: 'Thể thao', fa: 'ورزش', th: 'กีฬา', pl: 'Sport', uk: 'Спорт', ms: 'Sukan', nl: 'Sport', ro: 'Sport', el: 'Αθλητισμός', sv: 'Sport', cs: 'Sport', hu: 'Sport', he: 'ספורט', da: 'Sport', fi: 'Urheilu', no: 'Sport',
  },
  'Health': {
    vi: 'Sức khỏe', fa: 'سلامت', th: 'สุขภาพ', pl: 'Zdrowie', uk: 'Здоров’я', ms: 'Kesihatan', nl: 'Gezondheid', ro: 'Sănătate', el: 'Υγεία', sv: 'Hälsa', cs: 'Zdraví', hu: 'Egészség', he: 'בריאות', da: 'Sundhed', fi: 'Terveys', no: 'Helse',
  },
  'Education': {
    vi: 'Giáo dục', fa: 'آموزش', th: 'การศึกษา', pl: 'Edukacja', uk: 'Освіта', ms: 'Pendidikan', nl: 'Onderwijs', ro: 'Educație', el: 'Εκπαίδευση', sv: 'Utbildning', cs: 'Vzdělávání', hu: 'Oktatás', he: 'חינוך', da: 'Uddannelse', fi: 'Koulutus', no: 'Utdanning',
  },
  'Parliament': {
    vi: 'Quốc hội', fa: 'پارلمان', th: 'รัฐสภา', pl: 'Parlament', uk: 'Парламент', ms: 'Parlimen', nl: 'Parlement', ro: 'Parlament', el: 'Κοινοβούλιο', sv: 'Parlament', cs: 'Parlament', hu: 'Parlament', he: 'פרלמנט', da: 'Parlament', fi: 'Parlamentti', no: 'Parlament',
  },
  'Government': {
    vi: 'Chính phủ', fa: 'دولت', th: 'รัฐบาล', pl: 'Rząd', uk: 'Уряд', ms: 'Kerajaan', nl: 'Regering', ro: 'Guvern', el: 'Κυβέρνηση', sv: 'Regering', cs: 'Vláda', hu: 'Kormány', he: 'ממשלה', da: 'Regering', fi: 'Hallitus', no: 'Regjering',
  },
  'United Nations': {
    vi: 'Liên Hợp Quốc', fa: 'سازمان ملل', th: 'สหประชาชาติ', pl: 'ONZ', uk: 'ООН', ms: 'Pertubuhan Bangsa-Bangsa Bersatu', nl: 'Verenigde Naties', ro: 'ONU', el: 'ΟΗΕ', sv: 'FN', cs: 'OSN', hu: 'ENSZ', he: 'האו״ם', da: 'FN', fi: 'YK', no: 'FN',
  },
  'European Union': {
    vi: 'Liên minh Châu Âu', fa: 'اتحادیه اروپا', th: 'สหภาพยุโรป', pl: 'Unia Europejska', uk: 'Європейський Союз', ms: 'Kesatuan Eropah', nl: 'Europese Unie', ro: 'Uniunea Europeană', el: 'Ευρωπαϊκή Ένωση', sv: 'EU', cs: 'Evropská unie', hu: 'Európai Unió', he: 'האיחוד האירופי', da: 'EU', fi: 'EU', no: 'EU',
  },
  'President': {
    vi: 'Tổng thống', fa: 'رئیس‌جمهور', th: 'ประธานาธิบดี', pl: 'Prezydent', uk: 'Президент', ms: 'Presiden', nl: 'President', ro: 'Președinte', el: 'Πρόεδρος', sv: 'President', cs: 'Prezident', hu: 'Elnök', he: 'נשיא', da: 'Præsident', fi: 'Presidentti', no: 'President',
  },
  'Prime Minister': {
    vi: 'Thủ tướng', fa: 'نخست‌وزیر', th: 'นายกรัฐมนตรี', pl: 'Premier', uk: 'Прем’єр-міністр', ms: 'Perdana Menteri', nl: 'Premier', ro: 'Prim-ministru', el: 'Πρωθυπουργός', sv: 'Statsminister', cs: 'Premiér', hu: 'Miniszterelnök', he: 'ראש הממשלה', da: 'Statsminister', fi: 'Pääministeri', no: 'Statsminister',
  },
};
