import { Box } from '@mui/material';

function SvgWrap({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{ display: 'inline-flex', flex: 'none', alignItems: 'center', justifyContent: 'center', '& svg': { display: 'block' } }}
      className={className}
    >
      {children}
    </Box>
  );
}

export function PwaIconDownload({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v12M7 10l5 5 5-5" />
        <path d="M4 21h16" />
      </svg>
    </SvgWrap>
  );
}

export function PwaIconShare({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 16V4M8 8l4-4 4 4" />
        <path d="M5 20h14" />
      </svg>
    </SvgWrap>
  );
}

export function PwaIconPlusSquare({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    </SvgWrap>
  );
}

export function PwaIconMoreVertical({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="5" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="12" cy="19" r="1.8" />
      </svg>
    </SvgWrap>
  );
}

export function PwaIconMonitorDown({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4M9 12l3 3 3-3" />
      </svg>
    </SvgWrap>
  );
}

export function PwaIconChevronDown({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </SvgWrap>
  );
}

export function PwaIconChevronRight({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </SvgWrap>
  );
}

export function PwaIconChevronLeft({ size = 16 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M15 6l-6 6 6 6" />
      </svg>
    </SvgWrap>
  );
}

export function AppleLogo({ size = 20 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.92-2.85-.9.04-1.99.6-2.64 1.35-.57.65-1.07 1.71-.94 2.73 1 .08 2.04-.48 2.66-1.23z" />
      </svg>
    </SvgWrap>
  );
}

export function AndroidLogo({ size = 20 }: { size?: number }) {
  return (
    <SvgWrap>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-1.0003s.4482-.9993.9993-.9993c.551 0 .9993.4476.9993.9993s-.4483 1.0003-.9993 1.0003m-11.046 0c-.5511 0-.9993-.4486-.9993-1.0003s.4482-.9993.9993-.9993c.5511 0 .9993.4476.9993.9993s-.4482 1.0003-.9993 1.0003m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0223 3.503C15.5802 8.411 13.856 8.01 12 8.01c-1.856 0-3.5802.401-5.1368.9397L4.8409 5.4467a.416.416 0 00-.5676-.1521.416.416 0 00-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3432-4.1021-2.6889-7.5743-6.1185-9.4396" />
      </svg>
    </SvgWrap>
  );
}