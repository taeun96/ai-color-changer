// ============================================
// Google Apps Script - 피드백 수집용
// ============================================
//
// [설정 방법]
// 1. Google Sheets 새로 만들기 (이름: "AI Color Changer 피드백")
// 2. 첫 번째 행(헤더)에 입력: 타임스탬프 | 이름 | 유형 | 내용
// 3. 메뉴 > 확장 프로그램 > Apps Script 클릭
// 4. 아래 코드를 전부 붙여넣기 후 저장
// 5. 배포 > 새 배포 > 유형: "웹 앱" 선택
//    - 실행 주체: "나"
//    - 액세스 권한: "모든 사용자"
// 6. 배포 후 나오는 URL을 복사
// 7. .env 파일에 VITE_FEEDBACK_SCRIPT_URL=복사한URL 붙여넣기
// 8. vite 서버 재시작
//

function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);

  sheet.appendRow([
    data.timestamp || new Date().toISOString(),
    data.name || '',
    data.type === 'feature' ? '기능 요청' : '개선 요청',
    data.message || ''
  ]);

  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var rows = data.slice(1).map(function(row) {
    return {
      timestamp: row[0],
      name: row[1],
      type: row[2],
      message: row[3]
    };
  });

  return ContentService
    .createTextOutput(JSON.stringify(rows))
    .setMimeType(ContentService.MimeType.JSON);
}
