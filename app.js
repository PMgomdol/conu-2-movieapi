const API_KEY  = '683405b164d8f0f0f724db099b1ae8c3';
const API_URL  = 'https://api.themoviedb.org/3/movie/now_playing';
const IMG_BASE = 'https://image.tmdb.org/t/p/w500';
const IMG_PLACEHOLDER = 'https://placehold.co/150x225/111120/888?text=No+Image';

const pullBtn  = document.getElementById('pull-btn');
const retryBtn = document.getElementById('retry-btn');
const capsule  = document.getElementById('capsule');
const result   = document.getElementById('result');
const errorMsg = document.getElementById('error-msg');

let movies = [];
let busy   = false;

/* ── 영화 목록 불러오기 ── */
async function fetchMovies() {
  const res = await fetch(`${API_URL}?api_key=${API_KEY}&language=ko-KR&page=1`);
  if (!res.ok) throw new Error(`API 오류 (${res.status})`);
  const data = await res.json();
  if (!data.results?.length) throw new Error('영화 데이터가 없습니다.');
  return data.results;
}

/* ── 랜덤 영화 1편 선택 ── */
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/* ── 결과 카드 렌더 ── */
function renderResult(movie) {
  const poster = movie.poster_path ? `${IMG_BASE}${movie.poster_path}` : IMG_PLACEHOLDER;

  document.getElementById('result-poster').src         = poster;
  document.getElementById('result-poster').alt         = movie.title;
  document.getElementById('result-title').textContent  = movie.title;

  const origEl = document.getElementById('result-original');
  origEl.textContent = (movie.original_title && movie.original_title !== movie.title)
    ? movie.original_title : '';

  document.getElementById('result-date').textContent   = `개봉일 ${movie.release_date ?? '-'}`;
  document.getElementById('result-rating').textContent = `${movie.vote_average?.toFixed(1) ?? '-'}  (${(movie.vote_count ?? 0).toLocaleString()}명)`;
  document.getElementById('result-overview').textContent = movie.overview || '줄거리 정보가 없습니다.';

  result.classList.remove('hidden');
}

/* ── 에러 표시 ── */
function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

/* ── 캡슐 애니메이션 후 Promise resolve ── */
function waitAnimation(el, className, duration) {
  return new Promise(resolve => {
    el.classList.add(className);
    setTimeout(() => {
      el.classList.remove(className);
      resolve();
    }, duration);
  });
}

/* ── 뽑기 실행 ── */
async function doPull() {
  if (busy) return;
  busy = true;
  pullBtn.disabled = true;

  // 이전 결과 / 에러 초기화
  result.classList.add('hidden');
  errorMsg.classList.add('hidden');
  capsule.className = '';

  // 영화 목록 없으면 재요청
  if (!movies.length) {
    try {
      movies = await fetchMovies();
    } catch (err) {
      showError(`영화 목록을 불러오지 못했습니다. (${err.message})`);
      pullBtn.disabled = false;
      busy = false;
      return;
    }
  }

  const movie = pickRandom(movies);

  // prefers-reduced-motion 체크
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced) {
    // 애니메이션 없이 즉시 결과 표시
    renderResult(movie);
  } else {
    // 1. 흔들기 (0.5s)
    await waitAnimation(capsule, 'shake', 500);
    // 2. 드롭 (0.4s)
    await waitAnimation(capsule, 'drop', 400);
    // 3. 열리기 (0.4s)
    capsule.classList.add('open');
    await new Promise(r => setTimeout(r, 420));
    capsule.classList.remove('open');
    // 4. 결과 표시
    renderResult(movie);
  }

  pullBtn.disabled = false;
  busy = false;
}

/* ── 이벤트 바인딩 ── */
pullBtn.addEventListener('click', doPull);

retryBtn.addEventListener('click', () => {
  result.classList.add('hidden');
  doPull();
});

/* ── 초기 영화 목록 선제 로드 ── */
fetchMovies()
  .then(list => { movies = list; })
  .catch(() => { /* 버튼 클릭 시 재시도 */ });
