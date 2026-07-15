export async function getLocalHubReply(message, context = {}) {
  const prompt = (message || '').trim()
  const lower = prompt.toLowerCase()

  if (lower.includes('맛집')) {
    return '구미 지역의 맛집 정보는 커뮤니티 게시글에서 먼저 확인해보세요. 익명으로 후기를 남기면 더 많은 사람들이 참고할 수 있어요.'
  }

  if (lower.includes('후기')) {
    return `현재 ${context.posts?.length || 0}개의 게시글과 ${context.categories?.length || 0}개의 카테고리를 기반으로 지역 정보를 정리해드릴 수 있어요.`
  }

  if (lower.includes('검색')) {
    return '검색창에서 제목, 내용, 작성자 이름으로 원하는 게시글을 찾을 수 있어요.'
  }

  return 'LocalHub 챗봇입니다. 맛집, 여행 후기, 지역 정보에 대해 질문해보세요.'
}
