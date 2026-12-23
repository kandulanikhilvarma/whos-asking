"use client";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <button type="button" className="button solid" onClick={() => window.print()}>
      {children}
    </button>
  );
}
