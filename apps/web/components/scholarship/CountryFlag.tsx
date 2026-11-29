import { useId } from "react";
import { countryCode } from "@/lib/scholarship";
import { cn } from "@/lib/cn";

export function CountryFlag({ country, className }: { country?: string | null; className?: string }) {
  const code = countryCode(country);
  if (!code) return <WorldMark className={className} />;
  return (
    <img
      src={`https://flagcdn.com/w40/${code}.png`}
      alt=""
      width={40}
      height={30}
      loading="lazy"
      decoding="async"
      className={className ?? "h-4 w-6 rounded-sm object-cover"}
    />
  );
}

function WorldMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const ocean = `globe-ocean-${id}`;
  const shine = `globe-shine-${id}`;
  const clip = `globe-clip-${id}`;
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={cn(className, "size-4 shrink-0 overflow-visible")}
    >
      <defs>
        <radialGradient id={ocean} cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="28%" stopColor="#38BDF8" />
          <stop offset="58%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0B1B4A" />
        </radialGradient>
        <radialGradient id={shine} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <clipPath id={clip}>
          <circle cx="16" cy="15.2" r="11" />
        </clipPath>
      </defs>
      <ellipse cx="16" cy="28.4" rx="8.2" ry="1.7" fill="#0B1F4D" opacity="0.28" />
      <circle cx="16" cy="15.2" r="11" fill={`url(#${ocean})`} />
      <g clipPath={`url(#${clip})`}>
        <path
          d="M8.2 9.4c1.3-.9 2.5.1 2.5 1.5.5 1.3-.4 2 .5 3.3.7 1 .1 2.3-.8 2.9-1.1.7-2.3 0-2.6-1.2-.5-1.3 0-2-1-2.9-.6-.6-.2-2 .4-2.6.5-.4.7-.8 1-.1z"
          fill="#34D399"
        />
        <path
          d="M9.4 17.6c.7.2 1.1 1 .6 1.7-.4.8-1.3.7-1.8.1-.4-.6-.1-1.3.4-1.6.3-.1.5-.2.8-.2z"
          fill="#6EE7B7"
        />
        <path
          d="M14.8 11.6c1.5-.5 2.7.5 2.6 1.9.3 1.2-.5 1.8.1 3.1-.7 1.5-2.3 1.7-3.2.5-.8-1.1 0-2-.8-3-.5-.7.2-1.9 1.3-2.5z"
          fill="#4ADE80"
        />
        <path d="M16.2 10.2c.8-.2 1.5.4 1.3 1.1-.3.5-1 .4-1.4 0-.3-.4-.2-.9.1-1.1z" fill="#86EFAC" />
        <path
          d="M22.6 12.4c1.6.2 2.6 1.4 2.2 2.8-.2 1.5-1.2 2.1-2.4 1.6-1.1-.4-.8-1.6-1.2-2.5-.3-.8.2-1.8 1.4-1.9z"
          fill="#22C55E"
        />
        <ellipse cx="16" cy="15.2" rx="4.6" ry="11" fill="none" stroke="#E0F2FE" strokeWidth="0.7" opacity="0.55" />
        <ellipse cx="16" cy="15.2" rx="11" ry="3.6" fill="none" stroke="#E0F2FE" strokeWidth="0.65" opacity="0.45" />
        <path d="M5 12.2h22M5 18.4h22" fill="none" stroke="#DBEAFE" strokeWidth="0.55" opacity="0.4" />
      </g>
      <ellipse cx="11.6" cy="10.4" rx="4.4" ry="2.7" fill={`url(#${shine})`} />
      <path
        d="M22.8 20.4a11 11 0 0 0 3.4-8.2"
        fill="none"
        stroke="#BFDBFE"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}
