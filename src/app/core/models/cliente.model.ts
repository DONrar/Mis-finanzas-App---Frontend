export interface Cliente {
  id: number;
  nombreCompleto: string;
  documento?: string;
  usuario?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  observaciones?: string;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface ClienteRequest {
  nombreCompleto: string;
  documento?: string;
  usuario?: string;
  password?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  observaciones?: string;
}
