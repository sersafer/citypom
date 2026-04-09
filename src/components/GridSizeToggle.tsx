"use client";

import { useState } from "react";
import { GridSize } from "@/lib/types";
import { GRID_SIZES } from "@/lib/storage";
import { ConfirmDialog } from "./ConfirmDialog";
import styles from "./GridSizeToggle.module.css";

interface Props {
  current: GridSize;
  onChange: (size: GridSize) => void;
}

export function GridSizeToggle({ current, onChange }: Props) {
  const [pendingSize, setPendingSize] = useState<GridSize | null>(null);

  function handleChange(size: GridSize) {
    if (size === current) return;
    setPendingSize(size);
  }

  return (
    <>
      <div className={styles.wrap}>
        <span className={styles.label}>Grid size</span>
        <div className={styles.toggle}>
          {GRID_SIZES.map((size) => (
            <button
              key={size}
              id={`grid-size-${size}`}
              className={`${styles.btn} ${current === size ? styles.active : ""}`}
              onClick={() => handleChange(size)}
            >
              {size}×{size}
            </button>
          ))}
        </div>
      </div>

      {pendingSize !== null && (
        <ConfirmDialog
          message={`Switch to a ${pendingSize}×${pendingSize} grid? Your current city will be cleared.`}
          confirmLabel="Switch grid"
          onConfirm={() => {
            onChange(pendingSize);
            setPendingSize(null);
          }}
          onCancel={() => setPendingSize(null)}
        />
      )}
    </>
  );
}
