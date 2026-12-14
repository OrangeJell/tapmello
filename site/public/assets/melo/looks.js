// All paths use the same coordinate system as Melo's head.
const hats = {
  berry: `<g transform="rotate(-9 66 23)">
    <path fill="#cb214e" d="M29 27Q32 6 66 6T103 27Q101 39 86 36Q61 31 38 36Z"/>
    <path fill="#ff4864" d="M26 24C26 2 102-4 105 24Q105 33 92 31Q66 26 39 32Q26 34 26 24"/>
    <path fill="#42ac61" d="M66 8Q54 0 46 11L59 12 54 18Q66 18 68 12L82 14 75 9 85 7Q76 1 69 6L71 0H65Z"/>
    <path stroke="#fff0a0" stroke-width="3.4" stroke-linecap="round" d="m37 21 1 2m10-8 1 2m7 5 1 2m13-5v2m12 1-1 2m11-9-1 2m7 6-1 2"/></g>`,
  magic: `<path fill="#5537ae" d="M38 33Q57 -9 88 3L99 12 81 11 94 33Z"/>
    <path fill="#9970fe" d="M41 30Q58 2 78 4L63 14 57 29Z"/>
    <path d="M43 24Q61 18 88 23L92 33H39Z" fill="#f68c41"/>
    <path fill="#7750e6" d="M18 38Q20 24 64 27T115 39Q94 44 66 36Q43 34 18 38Z"/>
    <path fill="#ffe561" stroke="#b24c23" stroke-width="1" d="m67 14 4 7 9 1-7 6 2 8-8-4-8 4 2-8-6-6 8-1Z"/>
    <path fill="#ffe899" d="m100 7 3 6 6 3-6 2-3 7-2-7-7-2 7-3Z"/>`,
  beats: `<path fill="none" stroke="#183455" stroke-width="11" d="M20 55C16 -11 116 -11 112 55"/>
    <path fill="none" stroke="#38dfdf" stroke-width="6" d="M19 49C16 -9 116 -9 113 49"/>
    ${['', 'translate(132 0) scale(-1 1)']
      .map(
        (t) => `<g transform="${t} rotate(-8 20 56)">
    <rect x="12" y="37" width="20" height="38" rx="9" fill="#243354"/><rect x="8" y="41" width="17" height="30" rx="7" fill="#01b7bf"/>
    <rect x="9" y="41" width="13" height="26" rx="6" fill="#60f8eb"/><path fill="#203858" d="M17 45 11 56h4l-1 7 6-10h-4Z"/></g>`,
      )
      .join('')}`,
  frog: `<path fill="#369b63" d="M24 42Q30 3 66 10T108 42Q67 35 24 42"/>
    <path fill="#8bde63" d="M22 37Q33 6 66 9T110 37Q67 30 22 37"/>
    ${[45, 87].map((x) => `<g transform="translate(${x} 15)"><circle r="14" fill="#8bde63"/><circle r="10" fill="#fffdeb"/><circle r="6" fill="#263842"/><circle cx="2" cy="-2" r="2" fill="white"/><ellipse cy="14" rx="6" ry="2.7" fill="#ff9289"/></g>`).join('')}
    <path fill="none" stroke="#266a41" stroke-width="3" stroke-linecap="round" d="M60 24q6 6 12 0"/>`,
  bow: `<g transform="rotate(21 89 23)" stroke="#bc255e" stroke-width="2.4" stroke-linejoin="round">
    <path fill="#f74487" d="M87 24 67 44 80 41 83 47 90 26 105 46 106 38 118 39 93 21"/>
    <path fill="#ff80ad" d="M89 21Q59-12 62 22T89 25Q119 53 116 19T89 21"/>
    <path d="M74 19l12 5m19-6-12 6" stroke-linecap="round"/>
    <rect x="82" y="15" width="14" height="15" rx="5" fill="#fe4883"/>
    <path d="m66 16 2-5 5 1m30 0 5-2" stroke="white" stroke-width="3" stroke-linecap="round" fill="none"/></g>`,
  sailor: `<g transform="rotate(7 66 23)">
    <path fill="#fffdf3" stroke="#354479" stroke-width="2" d="M40 32C-1 -6 132 -6 92 32Z"/>
    <path fill="#204589" d="M37 22Q66 16 95 22L92 36Q65 31 40 36Z"/>
    <path fill="none" stroke="#ffcd4c" stroke-width="3" d="M40 27Q66 22 92 27"/>
    <circle cx="66" cy="22" r="13" fill="#142f66"/><path stroke="#ffda64" stroke-linecap="round" stroke-width="2.6" d="M66 18v11m-7-6q7 12 14 0m-11-2h8" fill="none"/><circle cx="66" cy="16" r="2.5" fill="#ffda64"/></g>`,
};
export function wear(svg, key) {
  svg.querySelector('.melo-extra')?.remove();
  if (!Object.hasOwn(hats, key)) return;
  const layer = document.createElementNS(svg.namespaceURI, 'g');
  layer.setAttribute('class', 'melo-extra');
  layer.innerHTML = hats[key];
  svg.querySelector('.melo-head').append(layer);
}
