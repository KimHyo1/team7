export async function getLocalHubReply(message, context = {}) {
  const prompt = (message || '').trim()
  const lower = prompt.toLowerCase()

  if (lower.includes('맛집')) {
    return '구미에서는 금오산 주변의 한식과 시장 음식이 특히 잘 어울립니다. 오늘 코스에 식사 포인트를 넣는 것도 좋습니다.'
  }

  if (lower.includes('축제')) {
    return `현재 ${context.festivals?.length || 0}개의 축제 데이터가 등록돼 있어요. 축제 중심으로 하루 코스를 짜면 만족도가 높습니다.`
  }

  if (lower.includes('추천')) {
    return `현재 ${context.places?.length || 0}개의 관광지와 ${context.posts?.length || 0}개의 커뮤니티 글을 기반으로 코스를 추천할 수 있습니다.`
  }

  return 'LocalHub는 현재 로컬 모드로 동작합니다. 관광지, 축제, 커뮤니티 글을 바탕으로 여행 코스를 제안해 드릴 수 있어요.'
}
