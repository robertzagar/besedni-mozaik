const WORDS = (window.SLO_WORDS && window.SLO_WORDS.length > 0)
  ? window.SLO_WORDS
  : ["LETO","ČAS","DAN","DELO","MESTO","ČLOVEK","DRŽAVA","SVET","TEKMA","EVRO","KONEC","URA","OTROK","STRAN","VLADA","DRUŽBA"];

const HINT_COST = 15;

let state = {
  level: parseInt(localStorage.getItem('bm_level')) || 1,
  solvedCount: parseInt(localStorage.getItem('bm_solved')) || 0,
  points: localStorage.getItem('bm_points') !== null ? parseInt(localStorage.getItem('bm_points')) : 30,
  rows: 8, cols: 8, grid: [], words: [], rack: [], selectedRackIdx: null, levelDone: false
};

function initLevelSelect() {
  const sel = document.getElementById('levelSelect');
  sel.innerHTML = '';
  for (let i = 1; i <= 20; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    const tier = i <= 3 ? 'Lahko' : i <= 8 ? 'Srednje' : 'Težko';
    opt.textContent = `${i} (${tier})`;
    if (i === state.level) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.onchange = () => {
    state.level = parseInt(sel.value) || 1;
    localStorage.setItem('bm_level', state.level);
    generatePuzzle();
  };
}

function getDifficulty(level) {
  if (level <= 3) return { size: 8, poolMax: Math.min(1200, WORDS.length), minLen: 3, maxLen: 5, targetWords: 4, prefill: 0.45 };
  if (level <= 8) return { size: 9, poolMax: Math.min(4500, WORDS.length), minLen: 3, maxLen: 6, targetWords: 5, prefill: 0.35 };
  return { size: 10, poolMax: WORDS.length, minLen: 3, maxLen: 8, targetWords: 6, prefill: 0.25 };
}

function canPlace(grid, word, r, c, dir) {
  const N = grid.length, dr = dir === 'V' ? 1 : 0, dc = dir === 'H' ? 1 : 0;
  if (r + dr * (word.length - 1) >= N || c + dc * (word.length - 1) >= N) return false;
  if (r - dr >= 0 && c - dc >= 0 && grid[r - dr][c - dc]) return false;
  const endR = r + dr * word.length, endC = c + dc * word.length;
  if (endR < N && endC < N && grid[endR][endC]) return false;
  let intersections = 0;
  for (let i = 0; i < word.length; i++) {
    const cr = r + dr * i, cc = c + dc * i, existing = grid[cr][cc];
    if (existing) {
      if (existing.solution !== word[i]) return false;
      intersections++;
    } else {
      const p1R = cr + (dir === 'H' ? -1 : 0), p1C = cc + (dir === 'V' ? -1 : 0);
      const p2R = cr + (dir === 'H' ? 1 : 0), p2C = cc + (dir === 'V' ? 1 : 0);
      if (p1R >= 0 && p1C >= 0 && grid[p1R][p1C]) return false;
      if (p2R < N && p2C < N && grid[p2R][p2C]) return false;
    }
  }
  return intersections > 0;
}

function generatePuzzle() {
  const cfg = getDifficulty(state.level);
  const pool = WORDS.slice(0, cfg.poolMax).filter(w => w.length >= cfg.minLen && w.length <= cfg.maxLen);
  for (let attempt = 0; attempt < 40; attempt++) {
    const N = cfg.size, grid = Array.from({ length: N }, () => Array(N).fill(null)), placed = [];
    const first = pool[Math.floor(Math.random() * pool.length)];
    const startR = Math.floor(N / 2), startC = Math.max(0, Math.floor((N - first.length) / 2));
    for (let i = 0; i < first.length; i++) {
      grid[startR][startC + i] = { solution: first[i], current: '', anchor: false, locked: false, status: '' };
    }
    placed.push({ word: first, r: startR, c: startC, dir: 'H' });
    for (let tries = 0; tries < 500 && placed.length < cfg.targetWords; tries++) {
      const cand = pool[Math.floor(Math.random() * pool.length)];
      if (placed.some(p => p.word === cand)) continue;
      const dir = placed.length % 2 === 1 ? 'V' : 'H';
      let ok = false;
      for (let r = 0; r < N && !ok; r++) {
        for (let c = 0; c < N && !ok; c++) {
          if (canPlace(grid, cand, r, c, dir)) {
            const dr = dir === 'V' ? 1 : 0, dc = dir === 'H' ? 1 : 0;
            for (let i = 0; i < cand.length; i++) {
              const cr = r + dr * i, cc = c + dc * i;
              if (!grid[cr][cc]) grid[cr][cc] = { solution: cand[i], current: '', anchor: false, locked: false, status: '' };
            }
            placed.push({ word: cand, r, c, dir });
            ok = true;
          }
        }
      }
    }
    if (placed.length >= 3) {
      const coords = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (grid[r][c]) coords.push([r, c]);
      coords.sort(() => Math.random() - 0.5);
      const anchorCount = Math.max(2, Math.floor(coords.length * cfg.prefill));
      for (let i = 0; i < anchorCount; i++) {
        const [r, c] = coords[i];
        grid[r][c].anchor = true; grid[r][c].locked = true; grid[r][c].current = grid[r][c].solution;
      }
      const rack = coords.slice(anchorCount).map(([r, c]) => grid[r][c].solution).sort(() => Math.random() - 0.5);
      Object.assign(state, { rows: N, cols: N, grid, words: placed, rack, selectedRackIdx: null, levelDone: false });
      document.getElementById('statusBanner').hidden = true;
      evaluateBoard(); render(); return;
    }
  }
}

function evaluateBoard() {
  for (let r = 0; r < state.rows; r++) for (let c = 0; c < state.cols; c++) if (state.grid[r][c]) state.grid[r][c].status = '';
  let greenWords = 0;
  for (const w of state.words) {
    const dr = w.dir === 'V' ? 1 : 0, dc = w.dir === 'H' ? 1 : 0, cells = [];
    for (let i = 0; i < w.word.length; i++) cells.push(state.grid[w.r + dr * i][w.c + dc * i]);
    if (cells.every(cell => cell.current !== '')) {
      if (cells.every(cell => cell.current === cell.solution)) {
        greenWords++;
        cells.forEach(cell => { cell.status = 'word-valid'; cell.locked = true; });
      } else {
        cells.forEach(cell => { if (cell.status !== 'word-valid') cell.status = 'word-invalid'; });
      }
    }
  }
  if (greenWords === state.words.length && !state.levelDone) {
    state.levelDone = true;
    state.solvedCount++;
    const reward = 10 + state.level * 2;
    state.points += reward;
    localStorage.setItem('bm_solved', state.solvedCount);
    localStorage.setItem('bm_points', state.points);
    const banner = document.getElementById('statusBanner');
    banner.innerHTML = `<span>Odlično! +${reward} točk!</span> <button id="nextLevelBtn" type="button">Naslednja stopnja</button>`;
    banner.hidden = false;
    document.getElementById('nextLevelBtn').onclick = () => {
      state.level = Math.min(20, state.level + 1);
      localStorage.setItem('bm_level', state.level);
      generatePuzzle();
    };
  }
  updateHUD();
}

function updateHUD() {
  document.getElementById('levelSelect').value = String(state.level);
  document.getElementById('solvedCount').textContent = state.solvedCount;
  document.getElementById('points').textContent = state.points;
  document.getElementById('hintBtn').disabled = state.points < HINT_COST || state.levelDone;
}

function placeRackTileToCell(rackIdx, r, c) {
  const cell = state.grid[r][c];
  if (!cell || cell.locked || !state.rack[rackIdx]) return;
  const letter = state.rack[rackIdx];
  if (cell.current !== '') state.rack[rackIdx] = cell.current;
  else state.rack.splice(rackIdx, 1);
  cell.current = letter; state.selectedRackIdx = null;
  evaluateBoard(); render();
}

function returnCellToRack(r, c) {
  const cell = state.grid[r][c];
  if (!cell || cell.locked || cell.current === '') return;
  state.rack.push(cell.current); cell.current = ''; state.selectedRackIdx = null;
  evaluateBoard(); render();
}

function moveCellToCell(r1, c1, r2, c2) {
  if (r1 === r2 && c1 === c2) return;
  const a = state.grid[r1][c1], b = state.grid[r2][c2];
  if (!a || !b || a.locked || b.locked || a.current === '') return;
  [a.current, b.current] = [b.current, a.current];
  evaluateBoard(); render();
}

function render() {
  const boardEl = document.getElementById('board');
  boardEl.style.gridTemplateColumns = `repeat(${state.cols}, 34px)`;
  boardEl.innerHTML = '';
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.grid[r][c], div = document.createElement('div');
      div.dataset.r = r; div.dataset.c = c;
      if (!cell) div.className = 'cell void';
      else if (cell.anchor) { div.className = `cell anchor ${cell.status}`; div.textContent = cell.current; }
      else {
        div.className = `cell slot ${cell.current ? 'filled' : ''} ${cell.status}`;
        div.textContent = cell.current;
        if (!cell.locked) {
          div.onclick = () => {
            if (state.selectedRackIdx !== null) placeRackTileToCell(state.selectedRackIdx, r, c);
            else if (cell.current !== '') returnCellToRack(r, c);
          };
          if (cell.current !== '') attachPointerDrag(div, { type: 'cell', r, c, letter: cell.current });
        }
      }
      boardEl.appendChild(div);
    }
  }
  const rackEl = document.getElementById('rack');
  rackEl.innerHTML = '';
  state.rack.forEach((letter, idx) => {
    const tile = document.createElement('div');
    tile.className = `tile ${state.selectedRackIdx === idx ? 'selected' : ''}`;
    tile.textContent = letter;
    tile.onclick = () => { state.selectedRackIdx = (state.selectedRackIdx === idx) ? null : idx; render(); };
    attachPointerDrag(tile, { type: 'rack', idx, letter });
    rackEl.appendChild(tile);
  });
}

function attachPointerDrag(el, source) {
  el.addEventListener('pointerdown', (e) => {
    const startX = e.clientX, startY = e.clientY;
    let ghost = null, dragging = false;
    const onMove = (ev) => {
      if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
        dragging = true;
        ghost = document.createElement('div');
        ghost.className = 'tile drag-ghost'; ghost.textContent = source.letter;
        document.body.appendChild(ghost);
      }
      if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
    };
    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (ghost) {
        ghost.remove();
        const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.cell');
        if (target && target.dataset.r !== undefined) {
          const tr = parseInt(target.dataset.r), tc = parseInt(target.dataset.c);
          if (source.type === 'rack') placeRackTileToCell(source.idx, tr, tc);
          else if (source.type === 'cell') moveCellToCell(source.r, source.c, tr, tc);
        } else if (source.type === 'cell' && document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#rack')) {
          returnCellToRack(source.r, source.c);
        }
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
}

document.getElementById('newBtn').onclick = () => generatePuzzle();
document.getElementById('hintBtn').onclick = () => {
  if (state.points < HINT_COST) return;
  for (let r = 0; r < state.rows; r++) for (let c = 0; c < state.cols; c++) {
    const cell = state.grid[r][c];
    if (cell && !cell.locked && cell.current !== cell.solution) {
      let idx = state.rack.indexOf(cell.solution);
      if (idx === -1) {
        // Pull the needed letter from another wrong board slot back into the rack first
        for (let r2 = 0; r2 < state.rows && idx === -1; r2++) {
          for (let c2 = 0; c2 < state.cols && idx === -1; c2++) {
            const other = state.grid[r2][c2];
            if (other && !other.locked && other.current === cell.solution && other.current !== other.solution) {
              returnCellToRack(r2, c2);
              idx = state.rack.indexOf(cell.solution);
            }
          }
        }
      }
      if (idx !== -1) {
        state.points -= HINT_COST;
        localStorage.setItem('bm_points', state.points);
        placeRackTileToCell(idx, r, c);
        return;
      }
    }
  }
};

let deferredPrompt = null;
const installBtn = document.getElementById('installBtn');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; installBtn.hidden = false; });
installBtn.onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; installBtn.hidden = true; };

initLevelSelect();
generatePuzzle();
