import { useState } from 'react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { useUsers } from '../../hooks/useUsers.js';
import { UserFormModal } from '../../components/UserFormModal/index.js';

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

  const handleToggleActive = async (user) => {
    await update.mutateAsync({ id: user.id, payload: { isActive: !user.isActive } });
    setToastMsg(ES.admin.users.savedToast);
  };

  const columns = [
    { key: 'name', header: ES.admin.users.colName, render: (r) => r.fullName },
    { key: 'email', header: ES.admin.users.colEmail, render: (r) => r.email },
    {
      key: 'role',
      header: ES.admin.users.colRole,
      render: (r) => (
        <Badge variant={r.role === 'admin' ? 'info' : 'neutral'}>
          {r.role === 'admin' ? ES.admin.users.roleAdmin : ES.admin.users.roleStaff}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: ES.admin.users.colStatus,
      render: (r) => (
        <Badge variant={r.isActive ? 'success' : 'error'}>
          {r.isActive ? ES.admin.users.active : ES.admin.users.inactive}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: ES.admin.users.colActions,
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditing(r);
              setModalOpen(true);
            }}
          >
            {ES.common.edit}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => handleToggleActive(r)}>
            {ES.admin.users.toggleActive}
          </Button>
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
          {ES.admin.users.addUser}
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
