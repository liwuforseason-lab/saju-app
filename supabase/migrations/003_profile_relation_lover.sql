-- ==========================================================================
--  3차 개발 — 사주 프로필 관계 태그에 '연인' 추가
--
--  화면에서는 본인 · 연인 · 가족 · 친구 · 기타 다섯 가지 태그를 씁니다.
--  기존 DB 제약은 'self/family/friend/other' 네 가지라 '연인'을 저장할 수 없었습니다.
--  이 마이그레이션을 Supabase SQL Editor 에서 실행하면 '연인'이 그대로 저장되고,
--  실행하지 않아도 API 가 'other'로 저장하며 화면 표시 태그는 브라우저가 기억합니다.
--
--  여러 번 실행해도 안전합니다.
-- ==========================================================================

alter table public.saju_profiles
  drop constraint if exists saju_profiles_relation_check;

alter table public.saju_profiles
  add constraint saju_profiles_relation_check
  check (relation in ('self', 'lover', 'family', 'friend', 'other'));

-- '본인' 프로필은 계정마다 하나만 남깁니다(가장 최근 것 유지).
with ranked as (
  select id,
         row_number() over (
           partition by user_id
           order by updated_at desc
         ) as rn
    from public.saju_profiles
   where relation = 'self'
)
update public.saju_profiles p
   set relation = 'other'
  from ranked r
 where p.id = r.id
   and r.rn > 1;
