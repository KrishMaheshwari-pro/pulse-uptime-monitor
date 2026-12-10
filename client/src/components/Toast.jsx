import { createContext, useContext, useState, useCallback } from 'react';

// A tiny toast system. Any component can grab the `notify` function via the
// useToast() hook and show a brief message — handy for confirming actions like
// "Monitor created" or surfacing an error without a jarring alert() dialog.
const ToastContext = createContext(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    // Index-based id (not Math.random) keeps it simple and dependency-free.
    const id = `${Date.now()}-${message}`;
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
