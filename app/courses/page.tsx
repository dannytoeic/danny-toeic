import type { Metadata } from 'next';
import Link from 'next/link';
import styles from './courses.module.css';

const base = 'https://danny-toeic.vercel.app';
const pageUrl = `${base}/courses`;
const courseList = 'https://www.pagoda21.com/pagoda21/speaker/30/SJW14/SpeakerDetailPage.do?pageNo=1&tabNo=1&subjcode=260#tab2';
const instructor = 'https://www.pagoda21.com/pagoda21/speaker/30/SJW14/SpeakerDetailPage.do?pageNo=1&tabNo=1&subjcode=260#tab0';
const review = 'https://blog.naver.com/jinwoo0/224532305657';
const originalReview = 'https://m.pagoda21.com/mpagoda21/review/ReviewDetailPage.do?brancode=30&idx=391444';
const pinned600 = 'https://www.instagram.com/p/Dd5NJKbnXbn/';
const pinnedHigh = 'https://www.instagram.com/p/Dd31EzKnT84/';
const kakaoChannel = 'https://pf.kakao.com/_thqjG';
const title = '부산대 토익학원 | 파고다 데니토익 600·800반 수강 안내';
const description = '부산대역 인근 파고다 데니토익. 토익 초보 600반부터 실전 800반까지 수업 방식, 개강 일정, 수강후기와 공식 수강신청 방법을 확인하세요.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  robots: { index: true, follow: true },
  openGraph: { type: 'website', title, description, url: pageUrl, siteName: '데니토익', locale: 'ko_KR', images: [{ url: `${base}/images/danny-course-cover.png`, width: 1200, height: 630, alt: '부산대 파고다 데니토익 600·800반 수강 안내' }] },
  twitter: { card: 'summary_large_image', title, description, images: [`${base}/images/danny-course-cover.png`] },
};

// Remove the January campaign from the evergreen page after January ends.
export const revalidate = 3600;
function januaryCampaignActive() {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = (kind: Intl.DateTimeFormatPartTypes) => date.find((p) => p.type === kind)?.value;
  const ym = `${part('year')}-${part('month')}`;
  return ym === '2026-12' || ym === '2027-01';
}

export default function CoursesPage() {
  const january = januaryCampaignActive();
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.shell + ' ' + styles.nav}>
          <Link href="/courses" className={styles.brand}><span className={styles.mark}>D.</span><span>데니토익<small>부산대 파고다</small></span></Link>
          <nav aria-label="수강 안내" className={styles.navLinks}><a href="#classes">강좌 소개</a><a href="#schedule">시간표</a><a href="#review">수강후기</a><Link href="/" className={styles.studentLink}>수강생 페이지</Link></nav>
        </div>
      </header>
      <main>
        <section className={styles.hero}>
          <div className={styles.shell + ' ' + styles.heroGrid}>
            <div>
              <p className={styles.eyebrow}><span className={styles.dot}/> 부산대역 인근 · 파고다어학원 부산대점</p>
              <h1>부산대 토익,<br/>기초부터 <em>실전까지.</em></h1>
              <p className={styles.subtitle}>토익은 시험장 밖에서 시나리오를 짜고,<br className={styles.desktopBreak}/> 시험장에서는 대본대로 움직이는 겁니다.</p>
              <p className={styles.intro}>문장을 보는 방법부터 문제풀이 순서까지. 데니토익에서 토익 초보를 위한 600반과 실전 800반을 만나보세요.</p>
              <div className={styles.heroActions}><a className={styles.primary} href={courseList}>파고다 공식 수강신청 <span aria-hidden="true">↗</span></a><a className={styles.kakaoButton} href={kakaoChannel}>카카오톡 1:1 상담 <span aria-hidden="true">↗</span></a><a className={styles.secondary} href="#classes">나에게 맞는 반 보기 <span aria-hidden="true">↓</span></a></div>
              {january && <p className={styles.opening}><span>2027년 1월</span> 1월 4일 개강 · 1·2월 수강 과정은 공식 강좌 안내에서 확인</p>}
            </div>
            <div className={styles.heroVisual} aria-label="600반 기초부터, 800반 실전까지">
              <div className={styles.visualTop}><span>DANNY TOEIC</span><span>부산대</span></div>
              <div className={styles.bigNumber}><span>600</span><i>→</i><span>800</span></div>
              <div className={styles.visualLabels}><span>문장 구조부터</span><span>정답 근거까지</span></div>
              <div className={styles.visualRule}/>
              <div className={styles.visualNote}><span>LC + RC</span><span>개념 · 적용 · 실전</span></div>
            </div>
          </div>
        </section>
        <section className={styles.section} id="classes">
          <div className={styles.shell}>
            <p className={styles.kicker}>01 / CLASS GUIDE</p>
            <h2>지금 내 토익에 맞는 반은?</h2>
            <p className={styles.sectionIntro}>처음 시작하는 분과 실전 문제풀이가 필요한 분, 학습 단계에 따라 공략법이 달라집니다.</p>
            <div className={styles.cardGrid}>
              <article id="class600" className={styles.courseCard}>
                <div className={styles.cardHeading}><span className={styles.badge}>기초부터</span><span className={styles.courseNo}>600+</span></div>
                <h3>600반 · 토익 입문</h3>
                <p>영어 문법이 막막하거나 첫 토익을 준비하는 분께 추천합니다. 문장을 보는 방법부터 시작하여 문법과 어휘를 문제에 적용하는 연습을 합니다.</p>
                <ul><li>RC: 문장 구조, 품사와 문법, Part 5부터 독해로 연결</li><li>LC: 문제 유형별 듣기와 소거법 연습</li><li>정규 수업·복습 자료·과제 활용</li></ul>
                <a href={courseList} className={styles.textLink}>600반 공식 강좌 확인 <span aria-hidden="true">↗</span></a>
              </article>
              <article id="class800" className={styles.courseCard}>
                <div className={styles.cardHeading}><span className={styles.badgeLight}>실전 공략</span><span className={styles.courseNo}>800+</span></div>
                <h3>800반 · 실전 문제풀이</h3>
                <p>기초를 정리한 뒤 점수가 정체되어 있거나 목표 점수를 높이고 싶은 분께 추천합니다. 실전 문제를 풀고 오답을 지우는 과정, 정답 근거를 깊이 있게 다룹니다.</p>
                <ul><li>RC: Part 5·6·7의 정답 근거와 풀이 순서</li><li>LC: 선택지 분석과 실전 유형 공략</li><li>시간 관리, 실전 문제풀이 및 복습</li></ul>
                <a href={courseList} className={styles.textLink}>800반 공식 강좌 확인 <span aria-hidden="true">↗</span></a>
              </article>
            </div>
          </div>
        </section>
        <section className={styles.softSection} id="schedule">
          <div className={styles.shell}>
            <p className={styles.kicker}>02 / SCHEDULE</p>
            <h2>수업 일정과 시간표</h2>
            {january ? <>
              <p className={styles.sectionIntro}>2027년 1월 기준. 1월 4일 개강, 실제 수강 가능한 요일과 과정은 신청 화면에서 확인해 주세요.</p>
              <div className={styles.timetableGrid}>
                <article className={styles.timeCard}><h3>600반</h3><dl><div><dt>오전</dt><dd>11:20–13:10</dd></div><div><dt>오후</dt><dd>14:30–16:20</dd></div><div><dt>저녁</dt><dd>19:10–21:00</dd></div></dl><p>월~목 정규 수업, 주5일 과정은 금요일 추가 수업이 포함됩니다.</p></article>
                <article className={styles.timeCard}><h3>800반</h3><dl><div><dt>오전</dt><dd>09:30–11:10</dd></div><div><dt>저녁</dt><dd>17:20–19:00</dd></div></dl><p>정규 수업은 월~목입니다.</p></article>
              </div>
            </> : <p className={styles.sectionIntro}>월별 개강일과 수업 시간이 달라질 수 있으니 최신 일정과 공식 수강신청 페이지를 확인해 주세요.</p>}
            <div className={styles.scheduleActions}><Link href="/" className={styles.secondary}>최신 월간 캘린더·시간표 확인 →</Link><a href={courseList} className={styles.primary}>수강료·신청 가능 강좌 확인 ↗</a></div>
          </div>
        </section>
        <section className={styles.section} id="review">
          <div className={styles.shell}>
            <p className={styles.kicker}>03 / STUDENT STORIES</p>
            <h2>기초부터 고득점까지, 실제 수강후기</h2>
            <p className={styles.sectionIntro}>수강생마다 출발점은 다릅니다. 실제 성적표와 수강후기를 바탕으로 데니토익에서의 변화를 소개합니다.</p>
            <div className={styles.cardGrid + ' ' + styles.storiesGrid}>
              <article className={styles.storyCard}>
                <div className={styles.storyLabel}>600반 대표 수강후기</div>
                <h3>600반에서 시작한 변화들</h3>
                <div className={styles.scoreGrid} aria-label="개별 수강생 성적 805점, 730점, 715점, 675점">
                  {[805,730,715,675].map((score) => <div className={styles.scoreCell} key={score}><strong>{score}</strong><span>점</span></div>)}
                </div>
                <p>출발점과 목표가 달랐던 네 명의 600반 수강생. 문장 구조와 문법 개념을 이해하고 문제에 적용하는 학습을 거쳐 각자의 목표에 도전했습니다.</p>
                <a href={pinned600} className={styles.textLink}>성적표와 600반 후기 원문 보기 ↗</a>
              </article>
              <article className={styles.storyCard + ' ' + styles.highStory}>
                <div className={styles.storyLabel}>데니토익 명예의 전당</div>
                <h3>900점대 고득점 달성</h3>
                <div className={styles.scoreGrid} aria-label="서로 다른 네 수강생 성적 955점, 955점, 955점, 940점">
                  {[955,955,955,940].map((score, index) => <div className={styles.scoreCell} key={index}><strong>{score}</strong><span>점</span></div>)}
                </div>
                <p>첫 토익 955점, 800점대 목표로 시작해 955점까지 도달한 학생, 문법을 감 대신 문장 구조와 근거로 풀며 940점을 달성한 학생 등 네 명의 실제 사례입니다.</p>
                <a href={pinnedHigh} className={styles.textLink}>성적표와 명예의 전당 후기 보기 ↗</a>
              </article>
            </div>
            <article className={styles.latestStory}>
              <div className={styles.latestScore}><span>최근 600반 수강 사례</span><strong>640<small>점</small></strong></div>
              <div className={styles.latestText}>
                <h3>완전 노베이스에서 두 달 만에 목표 달성</h3>
                <p>2026년 12월 26일 파고다 공식 수강후기. 600점 목표를 넘어 640점을 달성하고 800반을 준비한 학생의 사례입니다.</p>
                <div className={styles.reviewLinks}><a className={styles.textLink} href={review}>후기 자세히 읽기 ↗</a><a className={styles.mutedLink} href={originalReview}>파고다 후기 원문 ↗</a></div>
              </div>
            </article>
            <p className={styles.proofDisclaimer}>※ 실제 수강생의 개별 성적 및 후기입니다. 학습 상황에 따라 결과는 달라질 수 있습니다. 개인정보 보호를 위해 개인 정보는 표시하지 않습니다.</p>
          </div>
        </section>
        <section className={styles.softSection}>
          <div className={styles.shell}>
            <p className={styles.kicker}>04 / FAQ</p><h2>수업 전 자주 묻는 질문</h2>
            <div className={styles.faq}>
              <details><summary>토익을 처음 공부하는데 어느 반을 들어야 할까요?</summary><p>영어 기초가 약하거나 토익이 처음이라면 600반을 추천합니다. 문장을 보는 방법부터 시작해 품사와 문법을 이해하고 문제에 적용하는 순서로 진행합니다. 기본 문법을 알고 있지만 실전 풀이와 시간 관리에 어려움을 느낀다면 800반을 추천합니다. 현재 점수와 목표에 맞는 강좌는 <a className={styles.textLink} href={kakaoChannel}>데니토익 카카오톡 채널</a>에서 상담할 수 있습니다.</p></details>
              <details><summary>600반은 1개월과 2개월 중 어느 과정을 선택해야 하나요?</summary><p><strong>1개월 과정(추천):</strong> 월수 A과정과 화목 B과정을 모두 수강하여 한 달 안에 기초 문법 전체 진도를 마칩니다.</p><p><strong>2개월 과정(차선책):</strong> 월수만 또는 화목만 수강하여 같은 전체 진도를 두 달에 걸쳐 마칩니다. 월화수목 모두 수강하기 어려운 분을 위한 선택입니다.</p><p>방학 시즌에 1월과 2월 강좌를 한꺼번에 신청하는 방학집중반은 위의 요일별 2개월 과정과 구분하여 생각하시면 됩니다. <a className={styles.textLink} href="https://blog.naver.com/jinwoo0/224429210253">600반·800반 및 과정 선택 가이드 자세히 보기 ↗</a></p></details>
              <details><summary>600반 주4일과 주5일 과정은 무엇이 다른가요?</summary><p>주4일 과정은 정규 이론 및 문제풀이 수업입니다. 주5일 과정은 정규 수업에 금요일 엑기스 비법 전수 수업이 추가됩니다. 과정별 실제 수업 일정은 월간 캘린더와 공식 강좌 안내에서 확인하실 수 있습니다.</p></details>
              <details><summary>800반에서는 어떻게 공부하나요?</summary><p>실전 문제를 통해 정답의 근거와 오답을 소거하는 과정, 파트별 풀이 순서와 시간 관리 전략을 익힙니다. 단순히 문제를 풀고 해석하는 데 그치지 않고 시험장에서 활용할 수 있는 풀이법을 훈련합니다.</p></details>
              <details><summary>결석하거나 수업 내용을 다시 보고 싶다면?</summary><p>데니토익 전용 학습 홈페이지에서 수업 녹화 영상, 과제, 복습 자료, LC 음원과 해설 자료 등을 확인할 수 있습니다. 결석으로 놓친 수업을 보충하거나 이해가 부족한 부분을 반복 학습할 수 있습니다. 교차 수강이나 보충 방법은 수업 일정에 맞춰 데니쌤께 문의해 주세요.</p></details>
              <details><summary>스터디·특강·모의토익도 진행하나요?</summary><p>월별 일정에 따라 스터디와 특강, 모의토익 등을 운영합니다. 세부 일정과 참여 조건은 <Link className={styles.textLink} href="/">월간 캘린더</Link>와 수강 안내에서 확인하실 수 있습니다.</p></details>
              <details><summary>수업 시간은 어떻게 선택하나요?</summary><p>600반은 오전·오후·저녁, 800반은 오전·저녁 수업이 운영됩니다. <a className={styles.textLink} href="#schedule">최신 시간표</a>와 수강 가능한 요일을 확인한 뒤 본인의 일정에 맞는 강좌를 선택할 수 있습니다.</p></details>
              <details><summary>수강료와 할인 혜택은 어디에서 확인하나요?</summary><p>수강료는 기간, 과정 및 적용되는 프로모션에 따라 달라집니다. <a className={styles.textLink} href={courseList}>파고다 공식 강좌 안내</a>에서 확인하실 수 있으며, 과정 선택이나 교재 관련 문의는 <a className={styles.textLink} href={kakaoChannel}>데니토익 카카오톡 채널</a>로 상담하실 수 있습니다.</p></details>
              <details><summary>수강신청은 어디에서 할 수 있나요?</summary><p><a className={styles.textLink} href={courseList}>공식 수강신청</a> 버튼을 누르면 파고다 부산대 데니토익 강좌로 이동합니다. 신청과 결제는 파고다 공식 홈페이지에서 진행됩니다. 선택이 어려운 경우 <a className={styles.textLink} href={kakaoChannel}>데니쌤과 먼저 상담</a>한 뒤 신청하시면 됩니다.</p></details>
              <details><summary>학원은 어디에 있나요?</summary><p>부산대역에서 도보 약 2분 거리에 있는 파고다어학원 부산대점에서 현장 수업을 진행합니다. 자세한 위치와 강사 정보는 <a className={styles.textLink} href={instructor}>파고다 공식 강사 페이지</a>에서 확인하세요.</p></details>
            </div>
          </div>
        </section>
        <section className={styles.cta}>
          <div className={styles.shell + ' ' + styles.ctaInner}>
            <div><p className={styles.kicker}>DANNY TOEIC</p><h2>시험장에서 실행할 수 있는<br/>나만의 토익 공략법을 준비하세요.</h2><p>내게 맞는 반과 수강 일정이 궁금하다면 데니쌤에게 직접 상담해 보세요.</p></div>
            <div className={styles.ctaActions}><a className={styles.kakaoButton} href={kakaoChannel}>카카오톡 1:1 상담 ↗</a><a className={styles.ctaButton} href={courseList}>파고다 데니토익 수강신청 ↗</a></div>
          </div>
        </section>
      </main>
      <footer className={styles.footer}><div className={styles.shell}><strong>데니토익 · 파고다 부산대</strong><p>본 페이지는 데니토익 강좌 안내입니다. 수강신청 및 결제는 파고다 공식 홈페이지에서 이루어집니다.</p><div><a href={instructor}>파고다 공식 강사 소개</a><a href="https://blog.naver.com/jinwoo0">네이버 블로그</a><a href="https://www.instagram.com/danny_toeic/">인스타그램</a><a href="https://clip.naver.com/@danny_toeic">네이버 클립</a><a href={kakaoChannel}>카카오톡 상담</a><Link href="/">수강생 학습 홈페이지</Link></div></div></footer>
    </div>
  );
}
