import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }
    this.setState({ error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div
          role="alert"
          style={{
            padding: '20px',
            color: 'var(--cor-erro)',
            background: 'var(--cor-erro-bg)',
            border: '1px solid #fca5a5',
            borderRadius: 'var(--raio-controle)',
          }}
        >
          <h3 style={{ marginTop: 0 }}>Não foi possível exibir este conteúdo</h3>
          <p style={{ fontSize: '14px', color: 'var(--cor-texto-medio)' }}>
            Ocorreu um erro inesperado na interface. Tente novamente.
          </p>
          {import.meta.env.DEV && (
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '12px' }}>
              {this.state.error && this.state.error.toString()}
              {this.state.errorInfo && this.state.errorInfo.componentStack}
            </pre>
          )}
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, error: null, errorInfo: null })}
            style={{
              padding: '8px 16px',
              borderRadius: 'var(--raio-controle)',
              border: 'none',
              background: 'var(--cor-dourado)',
              color: '#fff',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Tentar novamente
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
