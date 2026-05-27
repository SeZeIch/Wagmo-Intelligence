import React from 'react';
import { T, S } from './theme';

export function KpiCard({ title, value, sub, color, icon }) {
  return (
    <div style={S.card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={S.cardTitle}>{title}</div>
          <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.03em", color: color || T.text }}>{value}</div>
          <div style={{ fontSize: 12, color: T.textMuted, marginTop: 4 }}>{sub}</div>
        </div>
        <div style={{ fontSize: 28, opacity: 0.6 }}>{icon}</div>
      </div>
    </div>
  );
}

export function FeatureBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 700, color }}>{value}%</span>
      </div>
      <div style={{ height: 8, borderRadius: 4, background: `${color}20` }}>
        <div style={{ height: 8, borderRadius: 4, background: color, width: `${value}%`, transition: "width 0.8s ease" }} />
      </div>
    </div>
  );
}
