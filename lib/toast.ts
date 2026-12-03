import { Toast } from "@base-ui/react/toast";

// Uygulama genelinde paylaşılan tek toast yöneticisi — Provider'a bağlanır,
// herhangi bir client component'ten (hook'a gerek olmadan) çağrılabilir.
export const toastManager = Toast.createToastManager();

export const toast = {
  success: (title: string, description?: string) => toastManager.add({ type: "success", title, description }),
  error: (title: string, description?: string) => toastManager.add({ type: "error", title, description }),
  info: (title: string, description?: string) => toastManager.add({ type: "info", title, description }),
};
