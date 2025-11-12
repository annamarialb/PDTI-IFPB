
import React, { useState, useCallback, useEffect } from 'react';
import { Priority, TicketType, TicketFormData, AlertStatus, Status, Ticket } from './types';
import FormField from './components/FormField';
import SelectField from './components/SelectField';
import Button from './components/Button';
import Alert from './components/Alert';
import TicketList from './components/TicketList';
import Dashboard from './components/Dashboard';
import { getTickets, createTicket, updateTicketStatus } from './services/api';
import { isFirebaseConfigured } from './services/firebase';
import FirebaseConfigWarning from './components/FirebaseConfigWarning';

const App: React.FC = () => {
  // Se o Firebase não estiver configurado, mostra uma tela de aviso ao invés do app.
  if (!isFirebaseConfigured) {
    return <FirebaseConfigWarning />;
  }
  
  const initialFormState: TicketFormData = {
    title: '',
    description: '',
    priority: Priority.Low,
    ticketType: TicketType.Error,
  };

  const [formData, setFormData] = useState<TicketFormData>(initialFormState);
  const [loading, setLoading] = useState<boolean>(false);
  const [alert, setAlert] = useState<{ status: AlertStatus; message: string }>({
    status: AlertStatus.Idle,
    message: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof TicketFormData, string>>>({});
  
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchTickets = useCallback(async (): Promise<boolean> => {
    setIsLoadingTickets(true);
    setFetchError(null);
    try {
      const fetchedTickets = await getTickets();
      // Sort by newest first
      fetchedTickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setTickets(fetchedTickets);
      return true; // Indicate success
    } catch (error) {
      console.error("Failed to fetch tickets:", error);
      const errorMessage = error instanceof Error ? error.message : 'Ocorreu um erro desconhecido ao carregar os chamados.';
      setFetchError(errorMessage);
      return false; // Indicate failure
    } finally {
      setIsLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = async () => {
      const success = await fetchTickets();
      if (!success) {
        console.warn("Initial fetch failed. Retrying in 3 seconds...");
        await new Promise(resolve => setTimeout(resolve, 3000));
        await fetchTickets(); // Second attempt. It will set the error state if it fails again.
      }
    };
    initialLoad();
  }, [fetchTickets]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof TicketFormData, string>> = {};
    if (!formData.title.trim()) {
      newErrors.title = 'Título é obrigatório.';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Descrição é obrigatória.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) {
      return;
    }

    setLoading(true);
    setAlert({ status: AlertStatus.Idle, message: '' });

    try {
      const newTicket = await createTicket(formData);
      
      setTickets(prevTickets => [newTicket, ...prevTickets]);
      setAlert({ status: AlertStatus.Success, message: 'Chamado registrado com sucesso!' });
      setFormData(initialFormState);
      setErrors({});

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.';
      setAlert({ status: AlertStatus.Error, message: errorMessage });
    } finally {
      setLoading(false);
    }
  }, [formData, initialFormState]);

  const handleUpdateStatus = async (ticketId: string, newStatus: Status) => {
    try {
        const updatedTicket = await updateTicketStatus(ticketId, newStatus);
        setTickets(prevTickets =>
            prevTickets.map(ticket =>
                ticket.id === ticketId ? updatedTicket : ticket
            )
        );
      } catch (error) {
        console.error("Failed to update status:", error);
        setAlert({ status: AlertStatus.Error, message: 'Falha ao atualizar status. Tente novamente.' });
      }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof TicketFormData]) {
        setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-start p-4 sm:p-6 md:p-8 bg-slate-100 dark:bg-slate-900 font-sans">
      {/* Form Container */}
      <div className="w-full max-w-2xl mx-auto">
        <div className="bg-white dark:bg-slate-800 shadow-2xl rounded-2xl p-6 sm:p-8 md:p-10">
          <div className="text-center mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 dark:text-white">
              Registro de Novo Chamado
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2">
              Preencha os campos abaixo para abrir um novo ticket de suporte.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="space-y-6">
              <FormField
                label="Título"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                error={errors.title}
                placeholder="Ex: Erro ao gerar relatório"
              />
              <FormField
                isTextArea
                label="Descrição"
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                error={errors.description}
                placeholder="Descreva o problema ou solicitação em detalhes..."
                rows={5}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SelectField
                  label="Prioridade"
                  id="priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleInputChange}
                  options={Object.values(Priority)}
                />
                <SelectField
                  label="Tipo"
                  id="ticketType"
                  name="ticketType"
                  value={formData.ticketType}
                  onChange={handleInputChange}
                  options={Object.values(TicketType)}
                />
              </div>
              <div className="pt-4">
                <Button loading={loading} />
              </div>
            </div>
          </form>
        </div>
        <div className="mt-6 h-12">
            <Alert status={alert.status} message={alert.message} />
        </div>
      </div>
      
      {/* Ticket List & Dashboard Container */}
      <div className="w-full max-w-5xl mx-auto mt-8">
          {isLoadingTickets ? (
              <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                  Carregando chamados...
              </div>
          ) : fetchError ? (
            <div className="text-center py-10 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-lg p-4">
              <p className="font-semibold text-lg">Falha ao Carregar Chamados</p>
              <p className="mt-2 text-sm max-w-xl mx-auto">{fetchError}</p>
              <button
                  onClick={() => fetchTickets()}
                  className="mt-4 px-4 py-2 text-sm text-white bg-brand-blue rounded-md hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-offset-2 dark:ring-offset-slate-800 focus:ring-brand-blue transition-colors"
              >
                  Tentar Novamente
              </button>
            </div>
          ) : tickets.length > 0 ? (
              <>
                <TicketList tickets={tickets} onUpdateStatus={handleUpdateStatus} />
                <div className="mt-8">
                  <Dashboard tickets={tickets} />
                </div>
              </>
          ) : (
            <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                Nenhum chamado para exibir.
            </div>
          )}
      </div>
    </div>
  );
};

export default App;
