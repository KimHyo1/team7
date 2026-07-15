<template>
  <section class="tab-content">
    <div class="board-header">
      <h3>구미 정보 공유 게시판</h3>
      <button class="btn-primary">✏️ 새 글 쓰기</button>
    </div>

    <table class="board-table">
      <thead>
        <tr>
          <th>번호</th>
          <th>제목</th>
          <th>작성일</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>3</td>
          <td>금오산 근처 맛집 추천해드립니다!</td>
          <td>2026.07.15</td>
        </tr>
        <tr>
          <td>2</td>
          <td>이번 주말 구미역 근처에서 하는 축제 정보</td>
          <td>2026.07.14</td>
        </tr>
        <tr>
          <td>1</td>
          <td>동락공원 주차장 꿀팁 공유해요</td>
          <td>2026.07.13</td>
        </tr>
      </tbody>
    </table>

    <div class="pagination">
      <span>&lt;</span>
      <span class="active">1</span>
      <span>2</span>
      <span>3</span>
      <span>&gt;</span>
    </div>
  </section>
</template>

<style scoped>
.tab-content {
  display: block;
}

.board-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
}

.board-table {
  width: 100%;
  border-collapse: collapse;
  text-align: center;
}

.board-table th,
.board-table td {
  padding: 12px;
  border-bottom: 1px solid #dee2e6;
}

.board-table th {
  background-color: #f1f3f5;
}

.pagination {
  text-align: center;
  margin-top: 20px;
}

.pagination span {
  margin: 0 5px;
  cursor: pointer;
}

.pagination .active {
  font-weight: bold;
  color: #0056b3;
}

.btn-primary {
  background-color: #0056b3;
  color: white;
  border: none;
  padding: 10px 15px;
  border-radius: 4px;
  cursor: pointer;
}
</style>