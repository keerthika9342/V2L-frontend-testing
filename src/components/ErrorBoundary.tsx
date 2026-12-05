import React from 'react'

interface Props { children: React.ReactNode }
interface State { error: Error | null }

// Wraps the whole app. If ANY page throws during render (bad API shape,
// undefined field, etc.) this catches it and shows a real error screen
// instead of leaving the user staring at a blank white page.
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch() {
    console.error('Unhandled UI rendering error.')
  }

  handleReload = () => {
    this.setState({ error: null })
    window.location.href = '/app/dashboard'
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 16,
          fontFamily: 'Inter, sans-serif', padding: 24, textAlign: 'center', background: '#eef4ff',
        }}>
          <div style={{ fontSize: 42 }}>⚠️</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Something went wrong</h2>
          <p style={{ color: '#64748b', maxWidth: 480 }}>
            {this.state.error.message || 'An unexpected error occurred while rendering this page.'}
          </p>
          <button
            onClick={this.handleReload}
            style={{
              background: '#0ea5e9', color: 'white', border: 'none', borderRadius: 10,
              padding: '10px 22px', fontSize: 15, fontWeight: 700, cursor: 'pointer',
            }}
          >
            Back to Dashboard
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
