import { EXTENDED_CORE_DICTIONARY } from './extendedLanguages';

export type NonEnTargetLang =
  | 'bn'
  | 'zh'
  | 'hi'
  | 'es'
  | 'fr'
  | 'ar'
  | 'pt'
  | 'ru'
  | 'ja'
  | 'ur'
  | 'de'
  | 'it'
  | 'tr'
  | 'ko'
  | 'id'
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

/**
 * Curated high-frequency newsroom & editorial dictionary across all 15 non-English editions.
 * Used for:
 *  1) Instant 0ms exact translation of tags, desks, bureaus, countries, and section labels.
 *  2) Grounding Gemini translation prompts with consistent, pure journalistic terminology.
 */
export const NEWSROOM_DICTIONARY: Record<string, Partial<Record<NonEnTargetLang, string>>> = {
  // Brand & Newsroom Desks
  'ALAMIVO': { bn: 'আলামিভো', zh: 'ALAMIVO', hi: 'अलामिवो', es: 'ALAMIVO', fr: 'ALAMIVO', ar: 'ألاميفو', pt: 'ALAMIVO', ru: 'ALAMIVO', ja: 'ALAMIVO', ur: 'الامیوو', de: 'ALAMIVO', it: 'ALAMIVO', tr: 'ALAMIVO', ko: 'ALAMIVO', id: 'ALAMIVO' },
  'ALAMIVO Global Desk': { bn: 'আলামিভো গ্লোবাল ডেস্ক', zh: 'ALAMIVO 全球新闻部', hi: 'अलामिवो ग्लोबल डेस्क', es: 'Mesa Global ALAMIVO', fr: 'Rédaction Mondiale ALAMIVO', ar: 'مكتب ألاميفو العالمي', pt: 'Redação Global ALAMIVO', ru: 'Международная редакция ALAMIVO', ja: 'ALAMIVO 国際編集部', ur: 'الامیوو گلوبل ڈیسک', de: 'ALAMIVO Auslandsredaktion', it: 'Redazione Globale ALAMIVO', tr: 'ALAMIVO Küresel Haber Masası', ko: 'ALAMIVO 글로벌 데스크', id: 'Redaksi Global ALAMIVO' },
  'ALAMIVO Photo Archive': { bn: 'আলামিভো ফটো আর্কাইভ', zh: 'ALAMIVO 图片档案库', hi: 'अलामिवो फोटो संग्रह', es: 'Archivo Fotográfico ALAMIVO', fr: 'Archives Photo ALAMIVO', ar: 'أرشيف صور ألاميفو', pt: 'Arquivo Fotográfico ALAMIVO', ru: 'Фотоархив ALAMIVO', ja: 'ALAMIVO 写真アーカイブ', ur: 'الامیوو فوٹو آرکائیو', de: 'ALAMIVO Fotoarchiv', it: 'Archivio Fotografico ALAMIVO', tr: 'ALAMIVO Fotoğraf Arşivi', ko: 'ALAMIVO 포토 아카이브', id: 'Arsip Foto ALAMIVO' },
  'Global Wire Bureau': { bn: 'আন্তর্জাতিক সংবাদ ব্যুরো', zh: '国际通讯社分社', hi: 'वैश्विक समाचार ब्यूरो', es: 'Oficina de Agencias Globales', fr: 'Bureau de Dépêches Mondiales', ar: 'مكتب الأنباء العالمي', pt: 'Escritório de Agências Globais', ru: 'Международное бюро новостей', ja: '国際通信支局', ur: 'عالمی خبررساں بیورو', de: 'Weltweites Nachrichtenbüro', it: 'Ufficio Stampa Globale', tr: 'Küresel Ajans Bürosu', ko: '글로벌 외신 데스크', id: 'Biro Berita Global' },
  'Wire Bureau': { bn: 'সংবাদ ব্যুরো', zh: '通讯社分社', hi: 'समाचार ब्यूरो', es: 'Oficina de Prensa', fr: 'Bureau de Presse', ar: 'مكتب الأنباء', pt: 'Agência de Notícias', ru: 'Бюро новостей', ja: '通信支局', ur: 'نیوز بیورو', de: 'Nachrichtenbüro', it: 'Agenzia di Stampa', tr: 'Haber Bürosu', ko: '통신 데스크', id: 'Biro Berita' },
  'Breaking News': { bn: 'ব্রেকিং নিউজ', zh: '突发新闻', hi: 'ताज़ा खबर', es: 'Última Hora', fr: 'Dernière Heure', ar: 'عاجل', pt: 'Últimas Notícias', ru: 'Срочные новости', ja: '速報', ur: 'بریکنگ نیوز', de: 'Eilmeldung', it: 'Ultime Notizie', tr: 'Son Dakika', ko: '속보', id: 'Berita Terkini' },
  'Developing Report': { bn: 'বিস্তারিত আসছে', zh: '持续报道', hi: 'विस्तृत रिपोर्ट जारी', es: 'Noticia en Desarrollo', fr: 'Reportage en Cours', ar: 'تقرير متطور', pt: 'Reportagem em Desenvolvimento', ru: 'Развивающийся репортаж', ja: '続報', ur: 'تفصیلات جاری', de: 'Aktueller Bericht', it: 'Notizia in Sviluppo', tr: 'Gelişen Haber', ko: '속보 진행 중', id: 'Laporan Berkembang' },
  'Exclusive': { bn: 'এক্সক্লুসিভ', zh: '独家报道', hi: 'एक्सक्लूसिव', es: 'Exclusiva', fr: 'Exclusif', ar: 'حصري', pt: 'Exclusivo', ru: 'Эксклюзив', ja: '独占', ur: 'خصوصی', de: 'Exklusiv', it: 'Esclusiva', tr: 'Özel Haber', ko: '단독', id: 'Eksklusif' },
  'Global': { bn: 'বিশ্ব', zh: '全球', hi: 'वैश्विक', es: 'Global', fr: 'Mondial', ar: 'عالمي', pt: 'Global', ru: 'Мир', ja: '世界', ur: 'عالمی', de: 'Global', it: 'Globale', tr: 'Küresel', ko: '글로벌', id: 'Global' },

  // Categories
  'International': { bn: 'আন্তর্জাতিক', zh: '国际', hi: 'अंतर्राष्ट्रीय', es: 'Internacional', fr: 'International', ar: 'دولي', pt: 'Internacional', ru: 'Международное', ja: '国際', ur: 'بین الاقوامی', de: 'International', it: 'Internazionale', tr: 'Dünya', ko: '국제', id: 'Internasional' },
  'National': { bn: 'জাতীয়', zh: '国内', hi: 'राष्ट्रीय', es: 'Nacional', fr: 'National', ar: 'وطني', pt: 'Nacional', ru: 'Национальное', ja: '国内', ur: 'قومی', de: 'National', it: 'Nazionale', tr: 'Ulusal', ko: '국내', id: 'Nasional' },
  'Politics': { bn: 'রাজনীতি', zh: '政治', hi: 'राजनीति', es: 'Política', fr: 'Politique', ar: 'سياسة', pt: 'Política', ru: 'Политика', ja: '政治', ur: 'سیاست', de: 'Politik', it: 'Politica', tr: 'Siyaset', ko: '정치', id: 'Politik' },
  'Economy': { bn: 'অর্থনীতি', zh: '经济', hi: 'अर्थव्यवस्था', es: 'Economía', fr: 'Économie', ar: 'اقتصاد', pt: 'Economia', ru: 'Экономика', ja: '経済', ur: 'معیشت', de: 'Wirtschaft', it: 'Economia', tr: 'Ekonomi', ko: '경제', id: 'Ekonomi' },
  'Business': { bn: 'ব্যবসা ও বাণিজ্য', zh: '商业', hi: 'व्यापार', es: 'Negocios', fr: 'Affaires', ar: 'أعمال', pt: 'Negócios', ru: 'Бизнес', ja: 'ビジネス', ur: 'کاروبار', de: 'Business', it: 'Affari', tr: 'İş Dünyası', ko: '비즈니스', id: 'Bisnis' },
  'Technology': { bn: 'প্রযুক্তি', zh: '科技', hi: 'प्रौद्योगिकी', es: 'Tecnología', fr: 'Technologie', ar: 'تكنولوجيا', pt: 'Tecnologia', ru: 'Технологии', ja: 'テクノロジー', ur: 'ٹیکنالوجی', de: 'Technologie', it: 'Tecnologia', tr: 'Teknoloji', ko: '기술', id: 'Teknologi' },
  'Sports': { bn: 'খেলাধুলা', zh: '体育', hi: 'खेल', es: 'Deportes', fr: 'Sports', ar: 'رياضة', pt: 'Esportes', ru: 'Спорт', ja: 'スポーツ', ur: 'کھیل', de: 'Sport', it: 'Sport', tr: 'Spor', ko: '스포츠', id: 'Olahraga' },
  'Education': { bn: 'শিক্ষা', zh: '教育', hi: 'शिक्षा', es: 'Educación', fr: 'Éducation', ar: 'تعليم', pt: 'Educação', ru: 'Образование', ja: '教育', ur: 'تعلیم', de: 'Bildung', it: 'Istruzione', tr: 'Eğitim', ko: '교육', id: 'Pendidikan' },
  'Entertainment': { bn: 'বিনোদন', zh: '娱乐', hi: 'मनोरंजन', es: 'Entretenimiento', fr: 'Divertissement', ar: 'ترفيه', pt: 'Entretenimento', ru: 'Развлечения', ja: 'エンターテインメント', ur: 'تفریح', de: 'Unterhaltung', it: 'Intrattenimento', tr: 'Eğlence', ko: '엔터테인먼트', id: 'Hiburan' },
  'Health': { bn: 'স্বাস্থ্য', zh: '健康', hi: 'स्वास्थ्य', es: 'Salud', fr: 'Santé', ar: 'صحة', pt: 'Saúde', ru: 'Здоровье', ja: '健康', ur: 'صحت', de: 'Gesundheit', it: 'Salute', tr: 'Sağlık', ko: '건강', id: 'Kesehatan' },
  'Lifestyle': { bn: 'জীবনযাপন', zh: '生活方式', hi: 'जीवनशैली', es: 'Estilo de Vida', fr: 'Style de Vie', ar: 'أسلوب الحياة', pt: 'Estilo de Vida', ru: 'Образ жизни', ja: 'ライフスタイル', ur: 'طرز زندگی', de: 'Lebensstil', it: 'Stile di Vita', tr: 'Yaşam', ko: '라이프스타일', id: 'Gaya Hidup' },
  'Crime': { bn: 'অপরাধ ও আইন', zh: '法制与犯罪', hi: 'अपराध एवं कानून', es: 'Crimen y Ley', fr: 'Justice et Faits Divers', ar: 'جريمة وقانون', pt: 'Crime e Lei', ru: 'Преступность и право', ja: '事件・司法', ur: 'جرم اور قانون', de: 'Kriminalität und Recht', it: 'Cronaca e Giustizia', tr: 'Suç ve Hukuk', ko: '사건·법률', id: 'Kriminal dan Hukum' },
  'Opinion': { bn: 'মতামত', zh: '观点', hi: 'राय', es: 'Opinión', fr: 'Opinion', ar: 'رأي', pt: 'Opinião', ru: 'Мнение', ja: 'オピニオン', ur: 'رائے', de: 'Meinung', it: 'Opinione', tr: 'Görüş', ko: '오피니언', id: 'Opini' },

  // Key Politics, Diplomacy & Institutions
  'Parliament': { bn: 'সংসদ', zh: '议会', hi: 'संसद', es: 'Parlamento', fr: 'Parlement', ar: 'البرلمان', pt: 'Parlamento', ru: 'Парламент', ja: '議会', ur: 'پارلیمنٹ', de: 'Parlament', it: 'Parlamento', tr: 'Parlamento', ko: '의회', id: 'Parlemen' },
  'Prime Minister': { bn: 'প্রধানমন্ত্রী', zh: '总理', hi: 'प्रधानमंत्री', es: 'Primer Ministro', fr: 'Premier Ministre', ar: 'رئيس الوزراء', pt: 'Primeiro-Ministro', ru: 'Премьер-министр', ja: '首相', ur: 'وزیر اعظم', de: 'Premierminister', it: 'Primo Ministro', tr: 'Başbakan', ko: '총리', id: 'Perdana Menteri' },
  'President': { bn: 'রাষ্ট্রপতি', zh: '总统', hi: 'राष्ट्रपति', es: 'Presidente', fr: 'Président', ar: 'الرئيس', pt: 'Presidente', ru: 'Президент', ja: '大統領', ur: 'صدر', de: 'Präsident', it: 'Presidente', tr: 'Cumhurbaşkanı', ko: '대통령', id: 'Presiden' },
  'Government': { bn: 'সরকার', zh: '政府', hi: 'सरकार', es: 'Gobierno', fr: 'Gouvernement', ar: 'الحكومة', pt: 'Governo', ru: 'Правительство', ja: '政府', ur: 'حکومت', de: 'Regierung', it: 'Governo', tr: 'Hükümet', ko: '정부', id: 'Pemerintah' },
  'Foreign Ministry': { bn: 'পররাষ্ট্র মন্ত্রণালয়', zh: '外交部', hi: 'विदेश मंत्रालय', es: 'Ministerio de Exteriores', fr: 'Ministère des Affaires Étrangères', ar: 'وزارة الخارجية', pt: 'Ministério das Relações Exteriores', ru: 'МИД', ja: '外務省', ur: 'وزارت خارجہ', de: 'Außenministerium', it: 'Ministero degli Esteri', tr: 'Dışişleri Bakanlığı', ko: '외교부', id: 'Kementerian Luar Negeri' },
  'Supreme Court': { bn: 'সুপ্রিম কোর্ট', zh: '最高法院', hi: 'सुप्रीम कोर्ट', es: 'Corte Suprema', fr: 'Cour Suprême', ar: 'المحكمة العليا', pt: 'Supremo Tribunal', ru: 'Верховный суд', ja: '最高裁判所', ur: 'سپریم کورٹ', de: 'Oberster Gerichtshof', it: 'Corte Suprema', tr: 'Yüksek Mahkeme', ko: '대법원', id: 'Mahkamah Agung' },
  'Election': { bn: 'নির্বাচন', zh: '选举', hi: 'चुनाव', es: 'Elección', fr: 'Élection', ar: 'الانتخابات', pt: 'Eleição', ru: 'Выборы', ja: '選挙', ur: 'انتخابات', de: 'Wahl', it: 'Elezioni', tr: 'Seçim', ko: '선거', id: 'Pemilu' },
  'Ceasefire': { bn: 'যুদ্ধবিরতি', zh: '停火', hi: 'युद्धविराम', es: 'Alto el Fuego', fr: 'Cessez-le-feu', ar: 'وقف إطلاق النار', pt: 'Cessar-fogo', ru: 'Прекращение огня', ja: '停戦', ur: 'جنگ بندی', de: 'Waffenstillstand', it: 'Cessate il Fuoco', tr: 'Ateşkes', ko: '휴전', id: 'Gencatan Senjata' },
  'Sanctions': { bn: 'নিষেধাজ্ঞা', zh: '制裁', hi: 'प्रतिबंध', es: 'Sanciones', fr: 'Sanctions', ar: 'عقوبات', pt: 'Sanções', ru: 'Санкции', ja: '制裁', ur: 'پابندیاں', de: 'Sanktionen', it: 'Sanzioni', tr: 'Yaptırımlar', ko: '제재', id: 'Sanksi' },
  'United Nations': { bn: 'জাতিসংঘ', zh: '联合国', hi: 'संयुक्त राष्ट्र', es: 'Naciones Unidas', fr: 'Nations Unies', ar: 'الأمم المتحدة', pt: 'Nações Unidas', ru: 'ООН', ja: '国連', ur: 'اقوام متحدہ', de: 'Vereinte Nationen', it: 'Nazioni Unite', tr: 'Birleşmiş Milletler', ko: '유엔', id: 'PBB' },
  'European Union': { bn: 'ইউরোপীয় ইউনিয়ন', zh: '欧盟', hi: 'यूरोपीय संघ', es: 'Unión Europea', fr: 'Union Européenne', ar: 'الاتحاد الأوروبي', pt: 'União Europeia', ru: 'Европейский союз', ja: '欧州連合', ur: 'یورپی یونین', de: 'Europäische Union', it: 'Unione Europea', tr: 'Avrupa Birliği', ko: '유럽연합', id: 'Uni Eropa' },
  'European Commission': { bn: 'ইউরোপীয় কমিশন', zh: '欧盟委员会', hi: 'यूरोपीय आयोग', es: 'Comisión Europea', fr: 'Commission Européenne', ar: 'المفوضية الأوروبية', pt: 'Comissão Europeia', ru: 'Европейская комиссия', ja: '欧州委員会', ur: 'یورپی کمیشن', de: 'Europäische Kommission', it: 'Commissione Europea', tr: 'Avrupa Komisyonu', ko: '유럽위원회', id: 'Komisi Eropa' },
  'Security Council': { bn: 'নিরাপত্তা পরিষদ', zh: '安理会', hi: 'सुरक्षा परिषद', es: 'Consejo de Seguridad', fr: 'Conseil de Sécurité', ar: 'مجلس الأمن', pt: 'Conselho de Segurança', ru: 'Совет Безопасности', ja: '安全保障理事会', ur: 'سلامتی کونسل', de: 'Sicherheitsrat', it: 'Consiglio di Sicurezza', tr: 'Güvenlik Konseyi', ko: '안전보장이사회', id: 'Dewan Keamanan' },
  'World Health Organization': { bn: 'বিশ্ব স্বাস্থ্য সংস্থা', zh: '世界卫生组织', hi: 'विश्व स्वास्थ्य संगठन', es: 'Organización Mundial de la Salud', fr: 'Organisation Mondiale de la Santé', ar: 'منظمة الصحة العالمية', pt: 'Organização Mundial da Saúde', ru: 'ВОЗ', ja: '世界保健機関', ur: 'عالمی ادارہ صحت', de: 'Weltgesundheitsorganisation', it: 'Organizzazione Mondiale della Sanità', tr: 'Dünya Sağlık Örgütü', ko: '세계보건기구', id: 'WHO' },
  'International Monetary Fund': { bn: 'আন্তর্জাতিক মুদ্রা তহবিল', zh: '国际货币基金组织', hi: 'अंतर्राष्ट्रीय मुद्रा कोष', es: 'Fondo Monetario Internacional', fr: 'Fonds Monétaire International', ar: 'صندوق النقد الدولي', pt: 'Fundo Monetário Internacional', ru: 'МВФ', ja: '国際通貨基金', ur: 'آئی ایم ایف', de: 'Internationaler Währungsfonds', it: 'Fondo Monetario Internazionale', tr: 'Uluslararası Para Fonu', ko: '국제통화기금', id: 'IMF' },
  'Human Rights': { bn: 'মানবাধিকার', zh: '人权', hi: 'मानवाधिकार', es: 'Derechos Humanos', fr: 'Droits de l’Homme', ar: 'حقوق الإنسان', pt: 'Direitos Humanos', ru: 'Права человека', ja: '人権', ur: 'انسانی حقوق', de: 'Menschenrechte', it: 'Diritti Umani', tr: 'İnsan Hakları', ko: '인권', id: 'Hak Asasi Manusia' },

  // Economy, Finance & Trade
  'Central Bank': { bn: 'কেন্দ্রীয় ব্যাংক', zh: '央行', hi: 'केंद्रीय बैंक', es: 'Banco Central', fr: 'Banque Centrale', ar: 'البنك المركزي', pt: 'Banco Central', ru: 'Центральный банк', ja: '中央銀行', ur: 'مرکزی بینک', de: 'Zentralbank', it: 'Banca Centrale', tr: 'Merkez Bankası', ko: '중앙은행', id: 'Bank Sentral' },
  'Interest Rates': { bn: 'সুদের হার', zh: '利率', hi: 'ब्याज दरें', es: 'Tasas de Interés', fr: 'Taux d’Intérêt', ar: 'أسعار الفائدة', pt: 'Taxas de Juros', ru: 'Процентные ставки', ja: '金利', ur: 'شرح سود', de: 'Zinssätze', it: 'Tassi di Interesse', tr: 'Faiz Oranları', ko: '금리', id: 'Suku Bunga' },
  'Inflation': { bn: 'মুদ্রাস্ফীতি', zh: '通货膨胀', hi: 'मुद्रास्फीति', es: 'Inflación', fr: 'Inflation', ar: 'التضخم', pt: 'Inflação', ru: 'Инфляция', ja: 'インフレ', ur: 'مہنگائی', de: 'Inflation', it: 'Inflazione', tr: 'Enflasyon', ko: '인플레이션', id: 'Inflasi' },
  'Stock Market': { bn: 'শেয়ার বাজার', zh: '股市', hi: 'शेयर बाजार', es: 'Bolsa de Valores', fr: 'Bourse', ar: 'سوق الأسهم', pt: 'Bolsa de Valores', ru: 'Фондовый рынок', ja: '株式市場', ur: 'اسٹاک مارکیٹ', de: 'Aktienmarkt', it: 'Borsa Valori', tr: 'Borsa', ko: '주식시장', id: 'Pasar Saham' },
  'Tariffs': { bn: 'শুল্ক', zh: '关税', hi: 'शुल्क', es: 'Aranceles', fr: 'Droits de Douane', ar: 'الرسوم الجمركية', pt: 'Tarifas', ru: 'Тарифы', ja: '関税', ur: 'ٹیرف', de: 'Zölle', it: 'Dazi', tr: 'Gümrük Tarifeleri', ko: '관세', id: 'Tarif' },
  'Remittance': { bn: 'রেমিট্যান্স', zh: '侨汇', hi: 'प्रवासी धन', es: 'Remesas', fr: 'Transferts de Fonds', ar: 'التحويلات المالية', pt: 'Remessas', ru: 'Денежные переводы', ja: '海外送金', ur: 'ترسیلات زر', de: 'Überweisungen', it: 'Rimesse', tr: 'Döviz Transferleri', ko: '송금', id: 'Remitansi' },
  'Trade Deficit': { bn: 'বাণিজ্য ঘাটতি', zh: '贸易逆差', hi: 'व्यापार घाटा', es: 'Déficit Comercial', fr: 'Déficit Commercial', ar: 'العجز التجاري', pt: 'Déficit Comercial', ru: 'Торговый дефицит', ja: '貿易赤字', ur: 'تجارتی خسارہ', de: 'Handelsdefizit', it: 'Deficit Commerciale', tr: 'Ticaret Açığı', ko: '무역적자', id: 'Defisit Perdagangan' },
  'Finance': { bn: 'অর্থায়ন', zh: '金融', hi: 'वित्त', es: 'Finanzas', fr: 'Finance', ar: 'المالية', pt: 'Finanças', ru: 'Финансы', ja: '金融', ur: 'مالیات', de: 'Finanzen', it: 'Finanza', tr: 'Finans', ko: '금융', id: 'Keuangan' },

  // Technology, Climate & Health
  'Artificial Intelligence': { bn: 'কৃত্রিম বুদ্ধিমত্তা', zh: '人工智能', hi: 'कृत्रिम बुद्धিমत्ता', es: 'Inteligencia Artificial', fr: 'Intelligence Artificielle', ar: 'الذكاء الاصطناعي', pt: 'Inteligência Artificial', ru: 'Искусственный интеллект', ja: '人工知能', ur: 'مصنوعی ذہانت', de: 'Künstliche Intelligenz', it: 'Intelligenza Artificiale', tr: 'Yapay Zeka', ko: '인공지능', id: 'Kecerdasan Buatan' },
  'Cybersecurity': { bn: 'সাইবার নিরাপত্তা', zh: '网络安全', hi: 'साइबर सुरक्षा', es: 'Ciberseguridad', fr: 'Cybersécurité', ar: 'الأمن السيبراني', pt: 'Cibersegurança', ru: 'Кибербезопасность', ja: 'サイバーセキュリティ', ur: 'سائبر سیکیورٹی', de: 'Cybersicherheit', it: 'Sicurezza Informatica', tr: 'Siber Güvenlik', ko: '사이버 보안', id: 'Keamanan Siber' },
  'Climate Change': { bn: 'জলবায়ু পরিবর্তন', zh: '气候变化', hi: 'जलवायु परिवर्तन', es: 'Cambio Climático', fr: 'Changement Climatique', ar: 'تغير المناخ', pt: 'Mudanças Climáticas', ru: 'Изменение климата', ja: '気候変動', ur: 'موسمیاتی تبدیلی', de: 'Klimawandel', it: 'Cambiamento Climatico', tr: 'İklim Değişikliği', ko: '기후 변화', id: 'Perubahan Iklim' },
  'Energy': { bn: 'জ্বালানি', zh: '能源', hi: 'ऊर्जा', es: 'Energía', fr: 'Énergie', ar: 'الطاقة', pt: 'Energia', ru: 'Энергетика', ja: 'エネルギー', ur: 'توانائی', de: 'Energie', it: 'Energia', tr: 'Enerji', ko: '에너지', id: 'Energi' },
  'Power Shortages': { bn: 'বিদ্যুৎ সংকট', zh: '电力短缺', hi: 'बिजली संकट', es: 'Escasez de Energía', fr: 'Pénuries d’Électricité', ar: 'نقص الكهرباء', pt: 'Escassez de Energia', ru: 'Дефицит электроэнергии', ja: '電力不足', ur: 'بجلی کی قلت', de: 'Stromknappheit', it: 'Carenza di Energia', tr: 'Elektrik Sıkıntısı', ko: '전력 부족', id: 'Krisis Listrik' },

  // Key Countries & Cities
  'Bangladesh': { bn: 'বাংলাদেশ', zh: '孟加拉国', hi: 'बांग्लादेश', es: 'Bangladés', fr: 'Bangladesh', ar: 'بنغلاديش', pt: 'Bangladesh', ru: 'Бангладеш', ja: 'バングラデシュ', ur: 'بنگلہ دیش', de: 'Bangladesch', it: 'Bangladesh', tr: 'Bangladeş', ko: '방글라데시', id: 'Bangladesh' },
  'Dhaka': { bn: 'ঢাকা', zh: '达卡', hi: 'ढाका', es: 'Daca', fr: 'Dacca', ar: 'دكا', pt: 'Daca', ru: 'Дакка', ja: 'ダッカ', ur: 'ڈھاکہ', de: 'Dhaka', it: 'Dacca', tr: 'Dakka', ko: '다카', id: 'Dhaka' },
  'Chattogram': { bn: 'চট্টগ্রাম', zh: '吉大港', hi: 'चटगाँव', es: 'Chattogram', fr: 'Chattogram', ar: 'شيتاغونغ', pt: 'Chattogram', ru: 'Чаттограм', ja: 'チャトグラム', ur: 'چٹاگانگ', de: 'Chattogram', it: 'Chattogram', tr: 'Chattogram', ko: '차토그램', id: 'Chattogram' },
  'United States': { bn: 'যুক্তরাষ্ট্র', zh: '美国', hi: 'अमेरिका', es: 'Estados Unidos', fr: 'États-Unis', ar: 'الولايات المتحدة', pt: 'Estados Unidos', ru: 'США', ja: '米国', ur: 'امریکہ', de: 'Vereinigte Staaten', it: 'Stati Uniti', tr: 'Amerika Birleşik Devletleri', ko: '미국', id: 'Amerika Serikat' },
  'China': { bn: 'চীন', zh: '中国', hi: 'चीन', es: 'China', fr: 'Chine', ar: 'الصين', pt: 'China', ru: 'Китай', ja: '中国', ur: 'چین', de: 'China', it: 'Cina', tr: 'Çin', ko: '중국', id: 'Tiongkok' },
  'India': { bn: 'ভারত', zh: '印度', hi: 'भारत', es: 'India', fr: 'Inde', ar: 'الهند', pt: 'Índia', ru: 'Индия', ja: 'インド', ur: 'بھارت', de: 'Indien', it: 'India', tr: 'Hindistan', ko: '인도', id: 'India' },
  'Russia': { bn: 'রাশিয়া', zh: '俄罗斯', hi: 'रूस', es: 'Rusia', fr: 'Russie', ar: 'روسيا', pt: 'Rússia', ru: 'Россия', ja: 'ロシア', ur: 'روس', de: 'Russland', it: 'Russia', tr: 'Rusya', ko: '러시아', id: 'Rusia' },
  'Ukraine': { bn: 'ইউক্রেন', zh: '乌克兰', hi: 'यूक्रेन', es: 'Ucrania', fr: 'Ukraine', ar: 'أوكرانيا', pt: 'Ucrânia', ru: 'Украина', ja: 'ウクライナ', ur: 'یوکرین', de: 'Ukraine', it: 'Ucraina', tr: 'Ukrayna', ko: '우크라이나', id: 'Ukraina' },
  'South Korea': { bn: 'দক্ষিণ কোরিয়া', zh: '韩国', hi: 'दक्षिण कोरिया', es: 'Corea del Sur', fr: 'Corée du Sud', ar: 'كوريا الجنوبية', pt: 'Coreia do Sul', ru: 'Южная Корея', ja: '韓国', ur: 'جنوبی کوریا', de: 'Südkorea', it: 'Corea del Sud', tr: 'Güney Kore', ko: '대한민국', id: 'Korea Selatan' },
  'Vietnam': { bn: 'ভিয়েতনাম', zh: '越南', hi: 'वियतनाम', es: 'Vietnam', fr: 'Vietnam', ar: 'فيتنام', pt: 'Vietnã', ru: 'Вьетнам', ja: 'ベトナム', ur: 'ویتنام', de: 'Vietnam', it: 'Vietnam', tr: 'Vietnam', ko: '베트남', id: 'Vietnam' },
  'Lebanon': { bn: 'লেবানন', zh: '黎巴嫩', hi: 'लेबनान', es: 'Líbano', fr: 'Liban', ar: 'لبنان', pt: 'Líbano', ru: 'Ливан', ja: 'レバノン', ur: 'لبنان', de: 'Libanon', it: 'Libano', tr: 'Lübnan', ko: '레바논', id: 'Lebanon' },
  'Middle East': { bn: 'মধ্যপ্রাচ্য', zh: '中东', hi: 'मध्य पूर्व', es: 'Oriente Medio', fr: 'Moyen-Orient', ar: 'الشرق الأوسط', pt: 'Oriente Médio', ru: 'Ближний Восток', ja: '中東', ur: 'مشرق وسطیٰ', de: 'Naher Osten', it: 'Medio Oriente', tr: 'Orta Doğu', ko: '중동', id: 'Timur Tengah' },
};

const LOWER_DICT_INDEX = new Map<string, Partial<Record<NonEnTargetLang, string>>>();
for (const [engTerm, translations] of Object.entries(NEWSROOM_DICTIONARY)) {
  LOWER_DICT_INDEX.set(engTerm.trim().toLowerCase(), { ...translations });
}
for (const [engTerm, extTr] of Object.entries(EXTENDED_CORE_DICTIONARY)) {
  const key = engTerm.trim().toLowerCase();
  const prev = LOWER_DICT_INDEX.get(key) || {};
  LOWER_DICT_INDEX.set(key, { ...prev, ...extTr });
}

/**
 * Instant 0ms lookup for exact terms (tags, categories, news desks, wire bureaus, countries).
 * Also handles dynamic bureau labels like "US Wire Bureau" -> localized form.
 */
export function lookupDictionaryExact(targetLang: string, term: string): string | null {
  const lang = targetLang.trim().toLowerCase() as NonEnTargetLang;
  const clean = String(term || '').trim();
  if (!clean) return null;

  const direct = LOWER_DICT_INDEX.get(clean.toLowerCase())?.[lang];
  if (direct) return direct;

  // Dynamic pattern: "<CC> Wire Bureau"
  const bureauMatch = clean.match(/^([A-Z]{2,3})\s+Wire Bureau$/i);
  if (bureauMatch) {
    const wireLabel = NEWSROOM_DICTIONARY['Wire Bureau']?.[lang];
    if (wireLabel) return `${bureauMatch[1].toUpperCase()} ${wireLabel}`;
  }

  // Dynamic pattern: "<Source> / ALAMIVO Archive"
  const archiveMatch = clean.match(/^(.+?)\s*\/\s*ALAMIVO Archive$/i);
  if (archiveMatch) {
    const photoLabel = NEWSROOM_DICTIONARY['ALAMIVO Photo Archive']?.[lang];
    if (photoLabel) return `${archiveMatch[1].trim()} / ${photoLabel}`;
  }

  return null;
}

/**
 * Extracts only the dictionary entries present in the provided source strings
 * so Gemini prompts remain compact, ultra-fast, and terminologically accurate.
 */
export function buildGlossaryPromptHints(targetLang: string, sourceTexts: string[]): string {
  const lang = targetLang.trim().toLowerCase() as NonEnTargetLang;
  const combined = sourceTexts.join(' ').toLowerCase();
  if (!combined) return '';

  const pairs: string[] = [];
  for (const [engTerm, trMap] of LOWER_DICT_INDEX.entries()) {
    const targetVal = trMap[lang];
    if (!targetVal || engTerm.length < 3) continue;
    if (combined.includes(engTerm)) {
      pairs.push(`${engTerm} => ${targetVal}`);
      if (pairs.length >= 24) break;
    }
  }
  if (pairs.length === 0) return '';
  return `PREFERRED NEWSROOM DICTIONARY (use these exact native terms when matching concepts appear):\n${pairs.join(' | ')}`;
}
