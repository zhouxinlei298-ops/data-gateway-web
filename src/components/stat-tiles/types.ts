export interface StatTile {
  label: string;
  value?: string | number | null;
  tone?: 'default' | 'success' | 'primary' | 'warning' | 'danger';
  hint?: string;
}
