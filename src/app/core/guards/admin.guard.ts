import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  
  // Verificamos si existe el ID de sesión del admin
  const adminId = sessionStorage.getItem('admin_id');
  
  if (adminId) {
    return true;
  }
  
  // Si no está logueado, redirige al login de administrador
  router.navigate(['/admin/login']);
  return false;
};
