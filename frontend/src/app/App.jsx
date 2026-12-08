import { BrowserRouter } from 'react-router-dom';
import { QueryProvider } from './providers/QueryProvider.jsx';
import { ThemeProvider } from './providers/ThemeProvider.jsx';
import { AuthProvider } from './providers/AuthProvider.jsx';
import { AppRoutes } from './routes/index.jsx';

export function App() {
  return (
    <QueryProvider>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryProvider>
  );
}
