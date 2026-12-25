interface FesCrestProps {
  compact?: boolean;
}

export function FesCrest({ compact = false }: FesCrestProps) {
  return (
    <div className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 22 : 26}
        height={compact ? 22 : 26}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M16 2.5L19.4 10.6L28 11.3L21.5 17L23.5 25.5L16 20.9L8.5 25.5L10.5 17L4 11.3L12.6 10.6L16 2.5Z"
          fill="#f5c056"
          fillOpacity="0.92"
        />
        <path
          d="M16 8L17.6 12.2L22 12.5L18.6 15.4L19.7 19.8L16 17.4L12.3 19.8L13.4 15.4L10 12.5L14.4 12.2L16 8Z"
          fill="#070d1c"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-[0.18em] text-[#f8f6ee] festive-subtitle-shadow ${
          compact ? 'text-base' : 'text-lg md:text-xl'
        }`}
      >
        F.E.S
      </span>
    </div>
  );
}
