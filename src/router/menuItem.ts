import { UserRole } from "@/contexts/auth/user";

export type MenuItem = {
  title: string;
  route?: string;
  icon?: React.ReactNode;
  subMenu?: MenuItem[];
  /**
   * Pantallas hermanas que comparten UNA fila del menú ("RCS": Monitoreo · Matriz).
   * Se cambia entre ellas desde la barra de arriba (HubNav).
   */
  tabs?: MenuItem[];
  roles?: UserRole[]; // Roles permitidos para este ítem
  badgeCount?: number; // Contador opcional (ej. notificaciones)
  hidden?: boolean; // Controla si el ítem está visible
  order?: number;
};
