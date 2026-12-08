import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Select } from '../../../../shared/components/ui/Select/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

const ROLE_OPTIONS = [
  { value: 'staff', label: ES.admin.users.roleStaff },
  { value: 'admin', label: ES.admin.users.roleAdmin },
];

export function UserFormModal({ isOpen, onClose, editingUser = null, isSaving = false, onSubmit }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('staff');

  useEffect(() => {
    if (isOpen) {
      setFullName(editingUser?.fullName || '');
      setEmail(editingUser?.email || '');
      setPassword('');
      setRole(editingUser?.role || 'staff');
    }
  }, [editingUser, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingUser) {
      const payload = { fullName: fullName.trim(), role };
      if (password.trim()) payload.password = password;
      onSubmit(payload);
    } else {
      onSubmit({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingUser ? ES.admin.users.modalEditTitle : ES.admin.users.modalCreateTitle}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Input
          label={ES.admin.users.fieldName}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        {!editingUser ? (
          <Input
            type="email"
            label={ES.admin.users.fieldEmail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        ) : null}
        <Input
          type="password"
          label={ES.admin.users.fieldPassword}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required={!editingUser}
        />
        <Select
          label={ES.admin.users.fieldRole}
          options={ROLE_OPTIONS}
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
            {ES.common.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {ES.common.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

UserFormModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  editingUser: PropTypes.object,
  isSaving: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
};
