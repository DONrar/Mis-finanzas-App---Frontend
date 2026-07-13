import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export const portalGuard: CanActivateFn = () => {
  const router = inject(Router);
  
  // Verificamos si existe el ID de sesión del cliente
  const portalId = sessionStorage.getItem('portal_cliente_id');
  
  if (portalId) {
    return true;
  }
  
  // Si no está logueado, redirige al login de clientes
  router.navigate(['/login']);
  return false;
};
