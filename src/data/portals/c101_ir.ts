import { buildCountryGroup, type HighCpmCountryGroup } from './types';

export const COUNTRIES_101_IR: HighCpmCountryGroup[] = [
  buildCountryGroup(
    101,
    'IR',
    'Iran',
    'Tier 3 · Persian Edition',
    [
      ['Tehran Times', 'www.tehrantimes.com', 'www.tehrantimes.com/rss', 'international'],
      ['IRNA (Islamic Republic News Agency)', 'en.irna.ir', 'en.irna.ir/rss', 'national'],
      ['Mehr News Agency', 'en.mehrnews.com', 'en.mehrnews.com/rss', 'national'],
      ['Tasnim News Agency', 'www.tasnimnews.com/en', 'www.tasnimnews.com/en/rss/feed/0/8/0/all', 'international'],
      ['ISNA (Iranian Students News Agency)', 'en.isna.ir', 'en.isna.ir/rss', 'national'],
      ['Press TV', 'www.presstv.ir', 'www.presstv.ir/rss.xml', 'international'],
      ['Financial Tribune', 'financialtribune.com', 'financialtribune.com/rss.xml', 'economy'],
      ['Tabnak', 'www.tabnak.ir', 'www.tabnak.ir/fa/rss/allnews', 'politics'],
      ['Khabaronline', 'www.khabaronline.ir', 'www.khabaronline.ir/rss', 'national'],
      ['Entekhab', 'www.entekhab.ir', 'www.entekhab.ir/fa/rss/allnews', 'politics'],
    ],
    'fa'
  ),
];
