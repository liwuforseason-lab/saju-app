"use client";

import {
  COUPANG_DISCLOSURE,
  COUPANG_REL,
  coupangItemUrl,
  coupangLinkLabel,
} from "@/lib/coupang";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

/** 풀이 뒤에 붙는 개운템 — 2~3개만, 제휴 고지를 상품보다 앞에 (체크리스트 #20) */
export default function ItemsCard({ engine, result }: Props) {
  const o = result.ohaeng;
  const elem = o.missing.length ? o.missing[0] : o.weakest;
  const info = engine.ELEM_INFO[elem];
  const items = (engine.LUCKY_ITEMS[elem] ?? []).slice(0, 3);
  const urls = items.map((item, index) =>
    coupangItemUrl(elem, index, item.query, engine.COUPANG_LINK_MAP),
  );

  const intro = o.missing.length
    ? `사주에 ${elem}(${info.hanja}) 기운이 없어요. ${elem}의 색과 소재를 일상에 더해 두면, 부족한 부분을 의식적으로 챙기게 됩니다.`
    : `가장 약한 ${elem}(${info.hanja}) 기운과 어울리는 색·소재예요. ${info.keyword}의 질감을 일상에 더해 보세요.`;

  return (
    <article className="card card--items reveal">
      <div className="card__head">
        <h3>
          <span>
            {elem}({info.hanja})
          </span>{" "}
          색·소재 참고 목록
        </h3>
        <span className="card__sub">부족한 기운 살펴보기</span>
      </div>
      <p className="body">{intro}</p>

      <p className="affiliate-note">
        <b>제휴 안내</b> — {COUPANG_DISCLOSURE}
      </p>

      <div className="items">
        {items.map((item, index) => {
          const url = urls[index];
          return (
            <a
              className="item"
              key={item.name}
              href={url}
              target="_blank"
              rel={COUPANG_REL}
            >
              <span className="item__emoji" aria-hidden="true">
                {item.emoji}
              </span>
              <span className="item__body">
                <span className="item__name">{item.name}</span>
                <span className="item__desc">{item.desc}</span>
                <span className="item__cta">{coupangLinkLabel(url)} →</span>
              </span>
            </a>
          );
        })}
      </div>

      <p className="disclosure">
        추천 목록은 부족한 오행의 색·소재를 고르는 참고용이며, 어떤 상품을 보든 사주
        점수와 해설은 달라지지 않습니다. 링크는 쿠팡 검색 결과로 이동합니다.
      </p>
    </article>
  );
}
