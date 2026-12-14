const paths={
  learn:'M4 4h10a3 3 0 0 1 3 3v13H6a3 3 0 0 1-3-3V5a1 1 0 0 1 1-1Zm-1 13a3 3 0 0 1 3-3h11M7 8h6M20 6v14',
  map:'M3 3h6v6H3zM15 15h6v6h-6zM9 6h6a3 3 0 0 1 3 3v6M6 9v6a3 3 0 0 0 3 3h6',
  library:'M4 4v16M8 4v16M12 7v13M15 5l5 15',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
  plus:'M5 12h14M12 5v14',
  shield:'M12 2l9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6',
  upload:'M12 16V3M7 8l5-5 5 5M3 15v6h18v-6',
  branch:'M6 8v9m0-3c0-3 12 0 12-6M3 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 20a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  projects:'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
  sources:'M14 4h6v6m0-6-10 10m0-9H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4',
  search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM16 16l5 5',
  menu:'M3 6h18M3 12h18M3 18h18',
  panel:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 3v18',
  moon:'M20 14A9 9 0 0 1 10 4a8.5 8.5 0 1 0 10 10Z',
  sun:'M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5m11-11L19 5',
  arrow:'M4 12h16m-7-7 7 7-7 7',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',down:'m6 9 6 6 6-6',
  play:'M6 4v16l13-8Z',pause:'M8 5v14M16 5v14',reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  cube:'m12 2 9 5v10l-9 5-9-5V7Zm0 20V12L3 7m9 5 9-5M7.5 4.5l9 5',
  layers:'m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5',
  maximize:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  minimize:'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  close:'M5 5l14 14M19 5 5 19',check:'m4 12 5 5L20 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',
  file:'M14 3H5v18h14V8Zm0 0v6h5M8 13h8m-8 4h5',
  target:'M20.9 11a9 9 0 1 1-8-8M16 12a4 4 0 1 1-4-4m0 4 9-9m-5 1v4h4',
  code:'m7 7-5 5 5 5M17 7l5 5-5 5m-3-14-4 18',
  database:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0ZM3 6v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
  bolt:'m14 2-11 12h8l-1 8 11-13h-8Z',
  monitor:'M3 4h18v13H3zM12 17v4m-4 0h8',
  bag:'M4 8h16l1 13H3ZM9 10V6a3 3 0 1 1 6 0v4',
  focus:'M8 3H3v5m13-5h5v5m0 8v5h-5m-8 0H3v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
};
export function icon(name,size=18){
  return `<svg class="ico ico-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
export function mark(){
  return `<svg class="atlas-mark" width="34" height="34" viewBox="0 0 36 36" aria-hidden="true"><path d="M2 23 18 14 34 23 18 32Z" fill="#5847e9"/><path d="M2 17 18 8 34 17 18 26Z" fill="#9284ff" stroke="var(--panel)" stroke-width="1.8"/><path d="M2 11 18 2 34 11 18 20Z" fill="#554afb" stroke="var(--panel)" stroke-width="1.8"/><path d="m12 11 6-3.3 6 3.3-6 3.3Z" fill="white"/></svg>`;
}
