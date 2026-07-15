export async function loadLocalDatasets() {
  const paths = [
    '/data/구미_경북권_관광지.json',
    '/data/구미_경북권_레포츠.json',
    '/data/구미_경북권_문화시설.json',
    '/data/구미_경북권_쇼핑.json',
    '/data/구미_경북권_숙박.json',
    '/data/구미_경북권_여행코스.json',
    '/data/구미_경북권_음식점.json',
    '/data/구미_경북권_축제공연행사.json'
  ];

  const datasets = {};
  await Promise.all(
    paths.map(async (path) => {
      try {
        const res = await fetch(path);
        datasets[path] = await res.json();
      } catch (error) {
        console.error('데이터 로드 실패:', path, error);
        datasets[path] = [];
      }
    })
  );

  return datasets;
}

export function retrieveRelevantSnippet(datasets, query, limit = 5) {
  const q = query.toLowerCase();
  const snippets = [];

  Object.values(datasets).forEach((items) => {
    if (!Array.isArray(items)) return;

    for (const item of items) {
      const text = [
        item.name || item.title || '',
        item.description || item.소개 || '',
        item.address || item.주소 || ''
      ].join(' ').toLowerCase();

      if (text.includes(q) || snippets.length < limit / 2) {
        snippets.push({
          title: item.name || item.title || '정보',
          short: (item.description || item.소개 || '').slice(0, 160),
        });
      }

      if (snippets.length >= limit) break;
    }
  });

  if (snippets.length === 0) {
    Object.values(datasets).forEach((items) => {
      if (!Array.isArray(items)) return;
      items.slice(0, 2).forEach((item) => {
        snippets.push({
          title: item.name || item.title || '정보',
          short: (item.description || item.소개 || '').slice(0, 100),
        });
      });
    });
  }

  return snippets
    .slice(0, limit)
    .map((item) => `- ${item.title}: ${item.short}`)
    .join('\n');
}