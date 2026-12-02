interface AppTitleProps {
  title: string;
}

export function AppTitle({ title }: AppTitleProps) {
  return (
    <h4 className="min-w-0 truncate text-sm font-bold opacity-90">{title}</h4>
  );
}
