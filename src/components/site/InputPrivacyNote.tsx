import Link from "next/link";

interface Props {
  /** 입력 화면 아래에 붙는 안내 (기본) */
  className?: string;
}

/**
 * 입력 전에 "무엇을 남기는지" 알려 주는 안내.
 * 실제 동작(브라우저 계산·주소 미포함·저장 시 서버 보관)과 같은 내용만 적습니다.
 */
export default function InputPrivacyNote({ className }: Props) {
  return (
    <p className={`input-privacy${className ? ` ${className}` : ""}`}>
      <span aria-hidden="true">🔒</span> 이름·생년월일·태어난 시간은 <b>이 브라우저에서 계산하는 데만</b>{" "}
      쓰고, 서버로 보내지 않으며 <b>주소(링크)에도 남기지 않아요</b>. <b>내 사주에 저장</b>을
      누르면 로그인한 계정에 <b>30일 동안</b> 보관된 뒤 자동으로 지워지고 로그아웃되며,
      저장 화면의 <b>저장 삭제</b>로 즉시 지울 수도 있어요. 궁합 보드 초대 링크로 참여하면 그
      보드의 순위로 저장돼요. 자세한 내용은 <Link href="/privacy">개인정보처리방침</Link>에서
      확인하세요.
    </p>
  );
}
