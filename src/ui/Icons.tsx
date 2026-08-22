export function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.75 5.5v13M16.25 5.5v13" />
    </svg>
  );
}

export function VolumeIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 9.5h3.2l4.2-3.5v12l-4.2-3.5H4.5z" />
      {!muted && <path d="M15.2 9.1c1.4 1.6 1.4 4.2 0 5.8M17.8 6.8c2.8 2.8 2.8 7.6 0 10.4" />}
      {muted && <path d="m15.2 9.2 4.6 5.6m0-5.6-4.6 5.6" />}
    </svg>
  );
}

export function TouchIcon() {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path d="M13.5 17.8v-7.6a2.5 2.5 0 0 1 5 0v5.3-2.7a2.3 2.3 0 0 1 4.6 0v3-1.4a2.2 2.2 0 0 1 4.4 0v5.9c0 7-4 11.2-10.2 11.2-4.4 0-7-2.4-9.3-5.7l-2.3-3.2a2.5 2.5 0 0 1 3.9-3.1l3.9 4.1" />
      <path d="M9.4 8.3a7.8 7.8 0 0 1 13.8-1.4M6.5 5.8A11.4 11.4 0 0 1 26.6 4" className="touch-wave" />
    </svg>
  );
}
