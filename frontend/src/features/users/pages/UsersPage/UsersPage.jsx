import { useState } from 'react';
import { Pencil, UserCheck, UserPlus, UserX } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { useUsers } from '../../hooks/useUsers.js';
import { UserFormModal } from '../../components/UserFormModal/index.js';

function formatRegisteredAt(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function UsersPage() {
  const { users, create, update } = useUsers();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const handleSave = async (payload) => {
    if (editing) {
      await update.mutateAsync({ id: editing.id, payload });
    } else {
      await create.mutateAsync(payload);
    }
    setModalOpen(false);
    setEditing(null);
    setToastMsg(ES.admin.users.savedToast);
  };

  const handleRoleChange = async (user, nextRole) => {
    if (nextRole === user.role) return;
    await update.mutateAsync({ id: user.id, payload: { role: nextRole } });
    setToastMsg(ES.admin.users.savedToast);
  };

  const handleToggleActive = async (user) => {
    await update.mutateAsync({ id: user.id, payload: { isActive: !user.isActive } });
    setToastMsg(ES.admin.users.savedToast);
  };

  const columns = [
    {
      key: 'user',
      header: 'Usuario',
      render: (r) => (
        <div className="min-w-[160px]">
          <p className="font-semibold text-slate-900 dark:text-slate-100 leading-tight">
            {r.fullName}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Rol',
      render: (r) => (
        <select
          aria-label={`Rol de ${r.fullName}`}
          value={r.role}
          disabled={update.isPending}
          onChange={(e) => handleRoleChange(r, e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-itsi-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <option value="admin">Administrador</option>
          <option value="staff">Funcionario</option>
        </select>
      ),
    },
    {
      key: 'approved',
      header: 'Aprobado',
      render: (r) => (
        <button
          type="button"
          disabled={update.isPending}
          onClick={() => handleToggleActive(r)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
            r.isActive
              ? 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
              : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
          }`}
        >
          {r.isActive ? (
            <UserCheck className="h-4 w-4 text-slate-700 dark:text-slate-200" aria-hidden="true" />
          ) : (
            <UserX className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          )}
          <span>{r.isActive ? 'Aprobado' : 'Desactivado'}</span>
        </button>
      ),
    },
    {
      key: 'registered',
      header: 'Registro',
      render: (r) => (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {formatRegisteredAt(r.createdAt)}
          </span>
          <button
            type="button"
            aria-label={`${ES.common.edit} ${r.fullName}`}
            onClick={() => {
              setEditing(r);
              setModalOpen(true);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            {ES.admin.users.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{ES.admin.users.subtitle}</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>{ES.admin.users.addUser}</span>
        </Button>
      </div>

      <Card>
        <Table columns={columns} rows={users} getRowKey={(r) => r.id} />
      </Card>

      <UserFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingUser={editing}
        isSaving={create.isPending || update.isPending}
        onSubmit={handleSave}
      />

      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
