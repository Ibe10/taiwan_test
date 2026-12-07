import { Dialog, type DialogProps } from './Dialog';

export type DrawerProps = Omit<DialogProps, 'placement' | 'role'>;

/** Side panel: a Dialog placed on the right, full screen on phones. */
export function Drawer(props: DrawerProps) {
  return <Dialog {...props} placement="right" />;
}
