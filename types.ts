export enum Priority {
  Low = 'Baixa',
  Medium = 'Média',
  High = 'Alta',
}

export enum TicketType {
  Error = 'Erro',
  Request = 'Solicitação',
  Doubt = 'Dúvida',
}

export enum Status {
  Open = 'Aberto',
  InProgress = 'Em Andamento',
  Resolved = 'Resolvido',
}

export interface TicketFormData {
  title: string;
  description: string;
  priority: Priority;
  ticketType: TicketType;
}

export interface Ticket extends TicketFormData {
  id: string;
  status: Status;
  createdAt: string;
}

export enum AlertStatus {
    Success = 'success',
    Error = 'error',
    Idle = 'idle',
}
