export function getWeatherSummary(region = '구미') {
  return {
    region,
    summary: `🌤️ ${region}시 날씨: 맑음 · 25°C`,
    advice: '야외 산책과 관광지 이동에 적합한 날씨입니다.'
  }
}
