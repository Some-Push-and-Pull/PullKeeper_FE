/** 가짜 화면 사진 (VIEW-005). 사진의 주소와 역할이 맞는지 볼 수 있게 글자로 적음 */

/** 어느 역할로도 찍지 못한 화면. "확인 필요" 확인용 */
const NEVER = ['/share/{token}'];
/** 팀장(2)의 사진만 없는 화면. "방문 기록 없음" 확인용 */
const NOT_VISITED = ['/polls/{pollId}'];

export function hasCapture(screen, roleId, access) {
  if (NEVER.includes(screen.path) || access === 'LOGIN_REDIRECT') return false;
  return !(roleId === 2 && NOT_VISITED.includes(screen.path));
}

const COLORS = { 1: '#e9eef6', 2: '#e8f1ec', 3: '#faf0d8', 4: '#f1ebf5' };

/** size가 full이면 원래 크기. 아래로 내려 볼 수 있게 창(1280 × 800)보다 길게 만듦 */
export const captureImage = (screen, role, access, size) => `
<svg xmlns="http://www.w3.org/2000/svg" ${size === 'full' ? 'width="1280" height="1600" viewBox="0 0 344 430"' : 'width="344" height="215"'} font-family="sans-serif">
  <rect width="344" height="430" fill="${COLORS[role.roleId]}" />
  <rect width="344" height="36" fill="#1f2023" />
  <text x="16" y="24" fill="#ffffff" font-size="16">${screen.path}</text>
  <text x="16" y="90" font-size="30" font-weight="bold">${role.displayName}</text>
  <text x="16" y="130" font-size="20">${access === 'DENIED' ? '접근 권한이 없습니다' : '화면 내용'}</text>
  <text x="16" y="410" font-size="14">사진의 맨 아래</text>
</svg>`;
