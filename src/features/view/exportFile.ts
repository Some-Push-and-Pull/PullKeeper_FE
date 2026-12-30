/** 서버가 준 파일 이름. 한글이 들어가 filename*로 인코딩되어 옴 (VIEW-011) */
export function fileNameOf(disposition: string | null, fallback: string): string {
  const [, encoded] = /filename\*=UTF-8''([^;]+)/i.exec(disposition ?? '') ?? [];
  return encoded ? decodeURIComponent(encoded.trim()) : fallback;
}

/** 받은 파일을 브라우저의 내려받기로 저장 */
export function saveFile(file: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  // 바로 지우면 저장을 시작하지 못하는 브라우저가 있음
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
