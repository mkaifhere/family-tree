"use client";
import { useState, ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function Panel({ trigger, title, children }: { trigger: ReactNode; title: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 pt-16" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg paper-card p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-medium text-ink">{title}</h2>
              <button onClick={() => setOpen(false)} aria-label="Close" className="text-ink/40 hover:text-ink">✕</button>
            </div>
            {children(() => setOpen(false))}
          </div>
        </div>
      )}
    </>
  );
}
