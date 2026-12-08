import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';

const CONFIDENCE_MAP = {
  alta: { variant: 'success', label: ES.chat.confidenceAlta },
  media: { variant: 'warning', label: ES.chat.confidenceMedia },
  baja: { variant: 'error', label: ES.chat.confidenceBaja },
};

export function ConfidenceBadge({ level }) {
  const entry = CONFIDENCE_MAP[level] || CONFIDENCE_MAP.baja;
  return <Badge variant={entry.variant}>{entry.label}</Badge>;
}

ConfidenceBadge.propTypes = {
  level: PropTypes.oneOf(['alta', 'media', 'baja']),
};
