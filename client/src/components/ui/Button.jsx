import { Link } from 'react-router-dom';

const buttonVariants = {
  primary: 'bg-brand text-white hover:bg-brand-hover shadow-sm',
  secondary: 'border border-line bg-surface text-ink hover:bg-canvas',
  soft: 'bg-brand-soft text-brand hover:bg-brand-border/60',
  ghost: 'text-ink-secondary hover:bg-canvas hover:text-ink',
};

export function Button({
  variant = 'primary',
  size = 'md',
  to,
  className = '',
  children,
  ...props
}) {
  const sizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs rounded-xl'
      : 'px-4 py-2.5 text-sm rounded-xl';

  const classes = `inline-flex items-center justify-center gap-2 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${
    buttonVariants[variant] || buttonVariants.primary
  } ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}
