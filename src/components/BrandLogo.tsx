type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const sizeStyles = {
  sm: {
    gap: 'gap-2.5',
    icon: 'h-9 w-9',
    divider: 'h-7',
    wordmark: 'h-7',
  },
  md: {
    gap: 'gap-2.5 sm:gap-3',
    icon: 'h-10 w-10 sm:h-11 sm:w-11',
    divider: 'h-8 sm:h-9',
    wordmark: 'h-8 sm:h-9',
  },
  lg: {
    gap: 'gap-3.5',
    icon: 'h-12 w-12',
    divider: 'h-10',
    wordmark: 'h-10',
  },
} as const;

export default function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const styles = sizeStyles[size];

  return (
    <span className={`inline-flex items-center ${styles.gap} ${className}`}>
      <img
        src="/logo-icon.png"
        alt=""
        width={216}
        height={216}
        draggable={false}
        className={`${styles.icon} shrink-0 object-contain transition-transform duration-300 group-hover:rotate-3 select-none`}
      />
      <span aria-hidden="true" className={`${styles.divider} w-px shrink-0 bg-white/80`} />
      <img
        src="/logo-wordmark.png"
        alt="Fourza Media Private Limited"
        width={710}
        height={215}
        draggable={false}
        className={`${styles.wordmark} w-auto shrink-0 object-contain select-none`}
      />
    </span>
  );
}
