import { useState } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

export function SuggestedQuestionsManager({ questions, isBusy = false, onAdd, onDelete }) {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd({ question: text.trim(), isActive: true, displayOrder: questions.length + 1 });
    setText('');
  };

  return (
    <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {ES.admin.settings.suggestedTitle}
      </h2>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <Input
            placeholder={ES.admin.settings.suggestedPlaceholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={isBusy}
          />
        </div>
        <Button type="submit" variant="secondary" disabled={!text.trim() || isBusy}>
          {ES.admin.settings.addSuggested}
        </Button>
      </form>

      <ul className="space-y-1.5">
        {questions.map((q) => (
          <li
            key={q.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800"
          >
            <span className="text-slate-800 dark:text-slate-200">{q.question}</span>
            <Button size="sm" variant="danger" disabled={isBusy} onClick={() => onDelete(q.id)}>
              {ES.common.delete}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

SuggestedQuestionsManager.propTypes = {
  questions: PropTypes.arrayOf(
    PropTypes.shape({ id: PropTypes.string.isRequired, question: PropTypes.string.isRequired }),
  ).isRequired,
  isBusy: PropTypes.bool,
  onAdd: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};
