import { useState } from 'react';
import PropTypes from 'prop-types';
import { Plus, Trash2 } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

function QuestionRow({ item, isBusy, onUpdate, onDelete }) {
  const [text, setText] = useState(item.text || item.question || '');
  const [position, setPosition] = useState(String(item.position ?? 1));

  const commitText = () => {
    const trimmed = text.trim();
    if (trimmed.length >= 5 && trimmed !== (item.text || item.question)) {
      onUpdate(item.id, { text: trimmed });
    }
  };

  const commitPosition = () => {
    const num = Number(position);
    if (Number.isInteger(num) && num >= 0 && num !== item.position) {
      onUpdate(item.id, { position: num });
    }
  };

  return (
    <tr className="border-t border-slate-100 dark:border-slate-800">
      <td className="py-2.5 pr-2 w-20">
        <input
          type="number"
          min={0}
          max={1000}
          aria-label="Orden"
          value={position}
          disabled={isBusy}
          onChange={(e) => setPosition(e.target.value)}
          onBlur={commitPosition}
          className="w-16 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-itsi-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </td>
      <td className="py-2.5 px-2">
        <input
          type="text"
          aria-label="Texto de pregunta"
          value={text}
          disabled={isBusy}
          onChange={(e) => setText(e.target.value)}
          onBlur={commitText}
          className="w-full min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-itsi-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </td>
      <td className="py-2.5 px-3 text-center w-24">
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(item.isActive)}
          aria-label="Activa"
          disabled={isBusy}
          onClick={() => onUpdate(item.id, { isActive: !item.isActive })}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
            item.isActive ? 'bg-itsi-800 dark:bg-itsi-500' : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
              item.isActive ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </td>
      <td className="py-2.5 pl-2 text-center w-16">
        <button
          type="button"
          aria-label={ES.common.delete}
          disabled={isBusy}
          onClick={() => onDelete(item.id)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 transition-colors"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
}

QuestionRow.propTypes = {
  item: PropTypes.shape({
    id: PropTypes.string.isRequired,
    text: PropTypes.string,
    question: PropTypes.string,
    position: PropTypes.number,
    isActive: PropTypes.bool,
  }).isRequired,
  isBusy: PropTypes.bool,
  onUpdate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

export function SuggestedQuestionsManager({
  questions,
  isBusy = false,
  onAdd,
  onUpdate,
  onDelete,
}) {
  const [newText, setNewText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (trimmed.length < 5) return;
    const maxPos = questions.reduce((m, q) => Math.max(m, Number(q.position || 0)), 0);
    onAdd({ text: trimmed, position: maxPos + 1, isActive: true });
    setNewText('');
  };

  return (
    <div className="space-y-4 pt-5 mt-5 border-t border-slate-200 dark:border-slate-800">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Preguntas sugeridas en el chat público
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Las primeras 4 preguntas activas se muestran como accesos rápidos en la pantalla inicial.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          placeholder="Nueva pregunta sugerida..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          disabled={isBusy}
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-itsi-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <Button type="submit" variant="primary" disabled={newText.trim().length < 5 || isBusy}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Agregar</span>
        </Button>
      </form>

      <div className="w-full overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              <th className="pb-2 pr-2">Orden</th>
              <th className="pb-2 px-2">Texto</th>
              <th className="pb-2 px-3 text-center">Activa</th>
              <th className="pb-2 pl-2 text-center">Eliminar</th>
            </tr>
          </thead>
          <tbody>
            {questions.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                  No hay preguntas sugeridas. Agrega una arriba para mostrarla en el chat.
                </td>
              </tr>
            ) : (
              questions.map((q) => (
                <QuestionRow
                  key={`${q.id}-${q.text}-${q.position}-${q.isActive}`}
                  item={q}
                  isBusy={isBusy}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

SuggestedQuestionsManager.propTypes = {
  questions: PropTypes.arrayOf(PropTypes.object).isRequired,
  isBusy: PropTypes.bool,
  onAdd: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};
