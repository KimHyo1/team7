const API_BASE = 'https://api.openweathermap.org/data/2.5/weather'

// Basic mapping from common Korean names to OpenWeatherMap city names (with country code)
const KOREAN_CITY_MAP = {
  '서울': 'Seoul,KR',
  '부산': 'Busan,KR',
  '대구': 'Daegu,KR',
  '인천': 'Incheon,KR',
  '광주': 'Gwangju,KR',
  '대전': 'Daejeon,KR',
  '울산': 'Ulsan,KR',
  '제주': 'Jeju,KR',
  '구미': 'Gumi,KR'
}

/**
 * Fetch current weather for a city using OpenWeatherMap
 * Returns normalized object or throws an Error
 */
export async function fetchCurrentWeather(city, apiKey) {
  if (!city) throw new Error('city required')
  if (!apiKey) throw new Error('API key required')

  // Map common Korean names to English+country when possible
  let query = city
  try {
    const trimmed = (city || '').trim()
    if (/[\u3131-\u318E\uAC00-\uD7A3]/.test(trimmed)) {
      // contains Hangul - try exact or inclusive match against known map
      for (const k in KOREAN_CITY_MAP) {
        if (trimmed === k || trimmed.includes(k)) {
          query = KOREAN_CITY_MAP[k]
          break
        }
      }
    }
  } catch (e) {
    // ignore mapping errors
  }

  const url = `${API_BASE}?q=${encodeURIComponent(query)}&appid=${encodeURIComponent(apiKey)}&units=metric&lang=kr`

  const res = await fetch(url)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = body.message || res.statusText || 'Weather API error'
    const err = new Error(msg)
    err.status = res.status
    throw err
  }

  const data = body

  // Normalize to a simple shape used by components
  const normalized = {
    city: data.name,
    country: data.sys?.country,
    temp: data.main?.temp,
    feels_like: data.main?.feels_like,
    humidity: data.main?.humidity,
    weather: data.weather?.[0]?.main || data.weather?.[0]?.description,
    weatherId: data.weather?.[0]?.id,
    icon: data.weather?.[0]?.icon,
    rain: data.rain?.['1h'] ?? data.rain?.['3h'] ?? 0,
    snow: data.snow?.['1h'] ?? data.snow?.['3h'] ?? 0,
    raw: data
  }

  return normalized
}

export default { fetchCurrentWeather }
export function getWeatherSummary(region = '구미') {
  return {
    region,
    summary: `🌤️ ${region}시 날씨: 맑음 · 25°C`,
    advice: '야외 산책과 관광지 이동에 적합한 날씨입니다.'
  }
}
