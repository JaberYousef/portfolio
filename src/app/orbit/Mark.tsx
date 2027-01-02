/** Planet, path, spacecraft. The film ends on exactly this drawing, so its proportions must match public/film/player.js. */
export const MARK = { width: 138, height: 27, x: 18, y: 13.5 };

export default function Mark() {
  return (
    <svg className="ob-mark" viewBox={`${-MARK.x} ${-MARK.y} ${MARK.width} ${MARK.height}`} fill="none" aria-hidden="true">
      <circle r="12" stroke="currentColor" strokeWidth="3" />
      <path d="M-17 12L17-12" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="-8.47" r="4.7" fill="#0a0b0b" />
      <circle cx="12" cy="-8.47" r="3.3" fill="#ff722f" />
      <text x="27" y="7.55" fill="currentColor" fontSize="22" fontWeight="650" letterSpacing=".88">
        ORBIT
      </text>
    </svg>
  );
}
