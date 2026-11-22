import { useRef, useState } from 'react';

const SNAPS = { peek: 0.3, half: 0.55, full: 0.9 }; // share of screen height

/** A sheet that sits over the map and snaps between peek, half and full. */
export default function BottomSheet({ header, children, onHeightChange }) {
  const [snap, setSnap] = useState('half');
  const [dragPx, setDragPx] = useState(null);
  const start = useRef(null);
  const sheet = useRef(null);

  const parentHeight = () => sheet.current?.parentElement.clientHeight ?? window.innerHeight;
  const heightPx = dragPx ?? SNAPS[snap] * parentHeight();

  const onPointerDown = (e) => {
    start.current = { y: e.clientY, h: heightPx, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!start.current) return;
    const dy = start.current.y - e.clientY;
    if (Math.abs(dy) > 4) start.current.moved = true;
    const max = parentHeight() * SNAPS.full;
    setDragPx(Math.min(max, Math.max(90, start.current.h + dy)));
  };
  const onPointerUp = () => {
    if (!start.current) return;
    const { moved } = start.current;
    start.current = null;
    let next;
    if (!moved) {
      // A tap on the handle cycles peek → half → full → peek.
      next = { peek: 'half', half: 'full', full: 'peek' }[snap];
    } else {
      const share = heightPx / parentHeight();
      next = Object.entries(SNAPS).reduce((best, [k, v]) =>
        Math.abs(v - share) < Math.abs(SNAPS[best] - share) ? k : best, 'peek');
    }
    setDragPx(null);
    setSnap(next);
    onHeightChange?.(SNAPS[next]);
  };

  return (
    <section
      ref={sheet}
      className={`sheet ${dragPx == null ? 'sheet-settled' : ''}`}
      style={{ height: heightPx }}
    >
      <div
        className="sheet-grip"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="button"
        tabIndex={0}
        aria-label="Resize list"
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSnap({ peek: 'half', half: 'full', full: 'peek' }[snap])}
      >
        <span className="sheet-handle" />
        {header}
      </div>
      <div className="sheet-body">{children}</div>
    </section>
  );
}
