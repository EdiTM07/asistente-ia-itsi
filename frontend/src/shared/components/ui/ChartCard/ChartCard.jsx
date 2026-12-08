import PropTypes from 'prop-types';
import { Card } from '../Card/index.js';

export function ChartCard({ title, subtitle = '', actions = null, children }) {
  return (
    <Card title={title} subtitle={subtitle} actions={actions}>
      <div className="w-full min-h-[180px] overflow-x-auto">{children}</div>
    </Card>
  );
}

ChartCard.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  actions: PropTypes.node,
  children: PropTypes.node.isRequired,
};
