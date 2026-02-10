import type { SVGProps } from 'react';

export function ArcherIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g transform="rotate(45 50 50)">
        <path d="M50 10C27.9086 10 10 27.9086 10 50C10 72.0914 27.9086 90 50 90" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/>
        <path d="M90 10L10 90" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/>
        <path d="M60 40L95 5" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/>
        <path d="M85 22L63 44" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
      </g>
    </svg>
  );
}

export function ArrowIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M25 50L95 50" stroke="currentColor" strokeWidth="6" strokeLinecap="round"/>
      <path d="M85 40L95 50L85 60" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5 95C-5 85 -5 65 15 55S55 65 55 85C55 105 35 115 5 95Z" fill="hsl(var(--primary))" transform="translate(5, -45) scale(0.8)"/>
    </svg>
  );
}

export function TargetIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <circle cx="50" cy="50" r="45" fill="white" stroke="#ccc" strokeWidth="2"/>
      <circle cx="50" cy="50" r="30" fill="hsl(var(--primary))" opacity="0.8"/>
      <circle cx="50" cy="50" r="15" fill="white"/>
      <path d="M50 42C45 35 35 38 35 48C35 58 50 65 50 65C50 65 65 58 65 48C65 38 55 35 50 42Z" fill="hsl(var(--primary))"/>
    </svg>
  );
}

export function HeartIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M19.5 12.572l-7.5 7.428-7.5-7.428a5 5 0 1 1 7.5-6.566 5 5 0 1 1 7.5 6.566z" />
    </svg>
  );
}
