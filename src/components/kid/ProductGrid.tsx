import Link from "next/link";
import { PRODUCTS, reportPath } from "@/lib/products";

/** 무료 리포트 6종 카드 */
export default function ProductGrid() {
  return (
    <section className="home-menu" id="menu">
      <div className="sec-head">
        <p className="sec-head__kicker">무료로 다 열려 있어요</p>
        <h2>오늘은 뭘 볼까요?</h2>
      </div>

      <div className="menu-grid">
        {PRODUCTS.map((product) => (
          <Link
            key={product.type}
            className={`menu-card menu-card--${product.accent}`}
            href={reportPath(product.type)}
            prefetch={false}
          >
            <span className="menu-card__hanja" aria-hidden="true">
              {product.hanja}
            </span>
            <span className="menu-card__emoji" aria-hidden="true">
              {product.emoji}
            </span>
            <b>{product.title}</b>
            <small>{product.tagline}</small>
            <span className="menu-card__free">무료</span>
          </Link>
        ))}
      </div>

      <Link className="wide-link" href="/board" prefetch={false}>
        <span className="wide-link__emoji" aria-hidden="true">
          💞
        </span>
        <span>
          <b>친구랑 궁합 줄세우기</b>
          <small>내 사주를 가운데 두고 순위 보기 · 무료</small>
        </span>
        <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
