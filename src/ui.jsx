import React from 'react';

const yenFormat = new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' });

export const yen = value => yenFormat.format(value);

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const random = (min, max) => min + Math.random() * (max - min);

export function Field({ label, children }) {
  return <label className="field">{label}{children}</label>;
}

export function Metric({ label, children }) {
  return <div className="metric"><span>{label}</span><strong>{children}</strong></div>;
}
