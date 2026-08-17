"use client";
import { useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";

type Member = {
  id: string; firstName: string; lastName: string | null; photoUrl: string | null;
  birthDate: string | null; deathDate: string | null; isLiving: boolean; gender: string;
};
type Relationship = { id: string; type: "parent_child" | "spouse"; personAId: string; personBId: string };

const NODE_W = 168;
const NODE_H = 92;
const COL_GAP = 40;
const ROW_GAP = 110;

export function TreeCanvas({ familyId, members, relationships, generations }: {
  familyId: string;
  members: Member[];
  relationships: Relationship[];
  generations: Map<string, number>;
}) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 40, y: 40 });
  const dragging = useRef<{ x: number; y: number } | null>(null);

  const { positions, maxX, maxY } = useMemo(() => {
    const byGen = new Map<number, Member[]>();
    members.forEach((m) => {
      const g = generations.get(m.id) ?? 0;
      byGen.set(g, [...(byGen.get(g) ?? []), m]);
    });
    const positions = new Map<string, { x: number; y: number }>();
    let maxX = 0;
    const gens = [...byGen.keys()].sort((a, b) => a - b);
    for (const g of gens) {
      const row = byGen.get(g)!;
      row.forEach((m, i) => {
        positions.set(m.id, { x: i * (NODE_W + COL_GAP), y: g * (NODE_H + ROW_GAP) });
      });
      maxX = Math.max(maxX, row.length * (NODE_W + COL_GAP));
    }
    const maxY = (Math.max(...gens, 0) + 1) * (NODE_H + ROW_GAP);
    return { positions, maxX, maxY };
  }, [members, generations]);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setScale((s) => Math.min(2, Math.max(0.4, s - e.deltaY * 0.001)));
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    setOffset({ x: e.clientX - dragging.current.x, y: e.clientY - dragging.current.y });
  };
  const onPointerUp = () => { dragging.current = null; };

  const parentChildLines = relationships.filter((r) => r.type === "parent_child");
  const spouseLines = relationships.filter((r) => r.type === "spouse");

  return (
    <div className="relative h-[calc(100vh-56px)] w-full overflow-hidden bg-parchment-deep/40 lg:h-[calc(100vh-0px)]">
      <div className="absolute right-4 top-4 z-10 flex gap-2">
        <button onClick={() => setScale((s) => Math.min(2, s + 0.15))} className="paper-card h-9 w-9 text-lg text-ink">+</button>
        <button onClick={() => setScale((s) => Math.max(0.4, s - 0.15))} className="paper-card h-9 w-9 text-lg text-ink">−</button>
        <button onClick={() => { setScale(1); setOffset({ x: 40, y: 40 }); }} className="paper-card px-3 text-xs text-ink">Reset</button>
      </div>

      <div
        className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: "0 0", width: maxX, height: maxY, position: "relative" }}
        >
          <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={maxX} height={maxY}>
            {parentChildLines.map((r) => {
              const a = positions.get(r.personAId), b = positions.get(r.personBId);
              if (!a || !b) return null;
              const x1 = a.x + NODE_W / 2, y1 = a.y + NODE_H;
              const x2 = b.x + NODE_W / 2, y2 = b.y;
              const midY = (y1 + y2) / 2;
              return <path key={r.id} d={`M${x1},${y1} C${x1},${midY} ${x2},${midY} ${x2},${y2}`} stroke="#A9772F" strokeWidth={1.5} fill="none" opacity={0.55} />;
            })}
            {spouseLines.map((r) => {
              const a = positions.get(r.personAId), b = positions.get(r.personBId);
              if (!a || !b) return null;
              const y = a.y + NODE_H / 2;
              return <line key={r.id} x1={a.x + NODE_W} y1={y} x2={b.x} y2={b.y + NODE_H / 2} stroke="#4B5D45" strokeWidth={2} strokeDasharray="4 3" opacity={0.6} />;
            })}
          </svg>

          {members.map((m) => {
            const p = positions.get(m.id);
            if (!p) return null;
            return (
              <Link
                key={m.id}
                href={`/families/${familyId}/members/${m.id}`}
                className="paper-card absolute flex items-center gap-3 p-3 hover:border-brass hover:shadow-sm transition-shadow"
                style={{ left: p.x, top: p.y, width: NODE_W, height: NODE_H }}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-line font-display text-sm text-ink/60 overflow-hidden">
                  {m.photoUrl ? <img src={m.photoUrl} alt="" className="h-full w-full object-cover" /> : m.firstName[0]}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{m.firstName} {m.lastName}</p>
                  <p className="truncate text-xs text-ink/50">
                    {m.birthDate?.slice(0, 4) ?? "?"}{!m.isLiving && m.deathDate ? ` – ${m.deathDate.slice(0, 4)}` : m.isLiving ? "" : " – ?"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
